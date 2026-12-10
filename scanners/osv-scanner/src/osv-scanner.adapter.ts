import { spawn } from "node:child_process";

import {
    mkdtemp,
    readFile,
    rm,
    realpath,
    stat,
} from "node:fs/promises";

import { tmpdir } from "node:os";
import { join, relative, isAbsolute } from "node:path";

import type {
    ScannerAdapter,
    ScannerContext,
    ScannerResult,
    NormalizedFinding,
    FindingSeverity,
} from "@repo/scanner-contracts";

/* ==========================================
   OSV REPORT TYPES
========================================== */

interface OsvPackage {
    name?: string;
    version?: string;
    ecosystem?: string;
    purl?: string;
}

interface OsvRangeEvent {
    introduced?: string;
    fixed?: string;
    last_affected?: string;
    limit?: string;
}

interface OsvAffected {
    package?: OsvPackage;

    ranges?: {
        type?: string;
        events?: OsvRangeEvent[];
    }[];
}

interface OsvVulnerability {
    id: string;
    summary?: string;
    details?: string;
    aliases?: string[];

    affected?: OsvAffected[];

    database_specific?: {
        severity?: string;
        cwe_ids?: string[];
    };

    references?: {
        type?: string;
        url?: string;
    }[];
}

interface OsvVulnerabilityGroup {
    ids?: string[];
    aliases?: string[];
    max_severity?: string | number;
}

interface OsvPackageResult {
    package: OsvPackage;
    groups?: OsvVulnerabilityGroup[];
    vulnerabilities?: OsvVulnerability[];
}

interface OsvSourceResult {
    source?: {
        path?: string;
        type?: string;
    };

    packages?: OsvPackageResult[];
}

interface OsvReport {
    results: OsvSourceResult[] | null;
}

/* ==========================================
   CVSS SCORE PARSING
========================================== */

function parseCvssScore(
    value?: string | number
): number | undefined {

    if (
        value === undefined ||
        String(value).trim() === ""
    ) {
        return undefined;
    }

    const score = Number(value);

    if (
        !Number.isFinite(score) ||
        score < 0 ||
        score > 10
    ) {
        return undefined;
    }

    return score;
}

/* ==========================================
   SEVERITY NORMALIZATION
========================================== */

function normalizeSeverity(
    score?: number,
    fallbackSeverity?: string
): FindingSeverity {

    if (score !== undefined) {

        if (score >= 9) return "CRITICAL";
        if (score >= 7) return "HIGH";
        if (score >= 4) return "MEDIUM";
        if (score > 0) return "LOW";

        return "INFO";
    }

    switch (fallbackSeverity?.toUpperCase()) {

        case "CRITICAL":
            return "CRITICAL";

        case "HIGH":
            return "HIGH";

        case "MODERATE":
        case "MEDIUM":
            return "MEDIUM";

        case "LOW":
            return "LOW";

        default:
            return "INFO";
    }
}

/* ==========================================
   FIXED VERSION EXTRACTION
========================================== */

function extractFixedVersions(
    vulnerability: OsvVulnerability,
    scannedPackage: OsvPackage
): string[] {

    const fixedVersions = new Set<string>();

    for (const affected of vulnerability.affected ?? []) {

        const affectedPackage = affected.package;

        if (
            !affectedPackage ||
            affectedPackage.name !== scannedPackage.name ||
            affectedPackage.ecosystem !== scannedPackage.ecosystem
        ) {
            continue;
        }

        for (const range of affected.ranges ?? []) {

            for (const event of range.events ?? []) {

                if (event.fixed) {
                    fixedVersions.add(event.fixed);
                }
            }
        }
    }

    return [...fixedVersions];
}

/* ==========================================
   FILE PATH NORMALIZATION
========================================== */

function normalizeFilePath(
    workspacePath: string,
    filePath?: string
): string | undefined {

    if (!filePath) {
        return undefined;
    }

    return isAbsolute(filePath)
        ? relative(workspacePath, filePath)
        : filePath;
}

/* ==========================================
   OSV SCANNER ADAPTER
========================================== */

export class OsvScannerAdapter implements ScannerAdapter {

    readonly name = "OSV_SCANNER" as const;

    readonly supportedTargets = [
        "LOCAL_DIRECTORY",
        "GIT_REPOSITORY",
    ] as const;

    /* ======================================
       AVAILABILITY CHECK
    ====================================== */

    async isAvailable(): Promise<boolean> {

        return new Promise((resolve) => {

            const child = spawn(
                "osv-scanner",
                ["--version"],
                {
                    stdio: "ignore",
                    timeout: 10_000,
                }
            );

            child.once("error", () => {
                resolve(false);
            });

            child.once("close", (code) => {
                resolve(code === 0);
            });
        });
    }

    /* ======================================
       EXECUTE SCAN
    ====================================== */

    async execute(
        context: ScannerContext
    ): Promise<ScannerResult> {

        const startedAt = new Date();

        /* ==================================
           VALIDATE WORKSPACE
        ================================== */

        if (!context.workspacePath) {
            throw new Error(
                "OSV Scanner requires a prepared local workspace"
            );
        }

        const workspacePath = await realpath(
            context.workspacePath
        );

        const workspaceStats = await stat(
            workspacePath
        );

        if (!workspaceStats.isDirectory()) {
            throw new Error(
                "OSV Scanner workspace must be a directory"
            );
        }

        /* ==================================
           TEMPORARY REPORT DIRECTORY
        ================================== */

        const tempDirectory = await mkdtemp(
            join(tmpdir(), "scanner-osv-")
        );

        const reportPath = join(
            tempDirectory,
            "report.json"
        );

        try {

            /* ==============================
               EXECUTE OSV SCANNER
            ============================== */

            const exitCode = await new Promise<number>(
                (resolve, reject) => {

                    const child = spawn(
                        "osv-scanner",
                        [
                            "scan",
                            "source",

                            "--offline",
                            "--recursive",
                            "--no-resolve",
                            "--allow-no-lockfiles",

                            "--x-exclude",
                            "node_modules",

                            "--x-exclude",
                            ".next",

                            "--x-exclude",
                            "dist",

                            "--x-exclude",
                            ".git",

                            "--format",
                            "json",

                            "--output-file",
                            reportPath,

                            ".",
                        ],
                        {
                            cwd: workspacePath,
                            stdio: "ignore",
                            timeout: 300_000,
                        }
                    );

                    child.once("error", reject);

                    child.once(
                        "close",
                        (code, signal) => {

                            if (signal) {
                                reject(
                                    new Error(
                                        `OSV Scanner terminated by ${signal}`
                                    )
                                );

                                return;
                            }

                            resolve(code ?? -1);
                        }
                    );
                }
            );

            /* ==============================
               EXIT CODE VALIDATION
            ============================== */

            if (exitCode !== 0 && exitCode !== 1) {

                return {
                    scanner: this.name,
                    success: false,
                    findings: [],
                    startedAt,
                    finishedAt: new Date(),
                    exitCode,
                    errorMessage:
                        `OSV Scanner exited with code ${exitCode}`,
                };
            }

            /* ==============================
               READ JSON REPORT
            ============================== */

            let report: OsvReport;

            try {

                report = JSON.parse(
                    await readFile(reportPath, "utf8")
                ) as OsvReport;

            } catch {

                throw new Error(
                    "OSV Scanner report is missing or invalid"
                );
            }

            /* ==============================
               VALIDATE REPORT
            ============================== */

            if (
                !report ||
                typeof report !== "object" ||
                (
                    report.results !== null &&
                    !Array.isArray(report.results)
                )
            ) {
                throw new Error(
                    "Invalid OSV Scanner report format"
                );
            }

            /* ==============================
               NORMALIZE FINDINGS
            ============================== */

            const findings: NormalizedFinding[] = [];

            for (const result of report.results ?? []) {

                const filePath = normalizeFilePath(
                    workspacePath,
                    result.source?.path
                );

                for (const packageResult of result.packages ?? []) {

                    const scannedPackage =
                        packageResult.package;

                    const packageName =
                        scannedPackage.name ?? "Unknown package";

                    const installedVersion =
                        scannedPackage.version ?? "Unknown";

                    for (
                        const vulnerability of
                        packageResult.vulnerabilities ?? []
                    ) {

                        const group = packageResult.groups?.find(
                            (item) =>
                                item.ids?.includes(vulnerability.id)
                        );

                        const aliases = [
                            ...new Set([
                                vulnerability.id,
                                ...(vulnerability.aliases ?? []),
                                ...(group?.aliases ?? []),
                            ]),
                        ];

                        const cveId = aliases.find(
                            (alias) => alias.startsWith("CVE-")
                        );

                        const cvssScore = parseCvssScore(
                            group?.max_severity
                        );

                        const fixedVersions = extractFixedVersions(
                            vulnerability,
                            scannedPackage
                        );

                        const recommendation =
                            fixedVersions.length === 1
                                ? `Upgrade ${packageName} to ${fixedVersions[0]} or a compatible patched version.`
                                : fixedVersions.length > 1
                                    ? `Review applicable patched versions of ${packageName}: ${fixedVersions.join(", ")}.`
                                    : "Review the vulnerability advisory for available remediation options.";

                        findings.push({

                            title:
                                vulnerability.summary ||
                                `${vulnerability.id} in ${packageName}`,

                            description:
                                vulnerability.details ||
                                `${packageName} ${installedVersion} is affected by ${vulnerability.id}.`,

                            severity: normalizeSeverity(
                                cvssScore,
                                vulnerability.database_specific?.severity
                            ),

                            ruleId:
                                cveId ?? vulnerability.id,

                            filePath,

                            recommendation,

                            rawData: {
                                vulnerabilityId: vulnerability.id,
                                aliases,
                                packageName,
                                installedVersion,
                                fixedVersions,
                                ecosystem: scannedPackage.ecosystem,
                                purl: scannedPackage.purl,
                                cvssScore,
                                originalSeverity:
                                    vulnerability.database_specific?.severity,
                                cweIds:
                                    vulnerability.database_specific?.cwe_ids,
                                sourceType: result.source?.type,
                                references: vulnerability.references,
                            },
                        });
                    }
                }
            }

            /* ==============================
               VALIDATE EXIT CODE CONSISTENCY
            ============================== */

            if (exitCode === 1 && findings.length === 0) {

                return {
                    scanner: this.name,
                    success: false,
                    findings: [],
                    startedAt,
                    finishedAt: new Date(),
                    exitCode,
                    errorMessage:
                        "OSV Scanner returned exit code 1 without vulnerability findings",
                };
            }

            /* ==============================
               RETURN SCAN RESULT
            ============================== */

            return {
                scanner: this.name,
                success: true,
                findings,
                startedAt,
                finishedAt: new Date(),
                exitCode,
            };

        } finally {

            /* ==============================
               CLEANUP TEMPORARY REPORT
            ============================== */

            await rm(tempDirectory, {
                recursive: true,
                force: true,
            });
        }
    }
}