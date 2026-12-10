import { spawn } from "node:child_process";

import {
    mkdtemp,
    readFile,
    rm,
    realpath,
    stat,
} from "node:fs/promises";

import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import type {
    ScannerAdapter,
    ScannerContext,
    ScannerResult,
    NormalizedFinding,
    FindingSeverity,
} from "@repo/scanner-contracts";

/* ==========================================
   SEMGREP REPORT TYPES
========================================== */

interface SemgrepPosition {
    line?: number;
    col?: number;
    offset?: number;
}

interface SemgrepMetadata {
    recommendation?: string;
    category?: string;
    technology?: string[];
    cwe?: string[];
}

interface SemgrepFinding {
    check_id?: string;
    path?: string;

    start?: SemgrepPosition;
    end?: SemgrepPosition;

    extra?: {
        message?: string;
        severity?: string;
        metadata?: SemgrepMetadata;
        engine_kind?: string;
        fix?: string;
    };
}

interface SemgrepReport {
    version?: string;
    results: SemgrepFinding[];
    errors: unknown[];
}

/* ==========================================
   RULE CONFIGURATION
========================================== */

const RULES_PATH = fileURLToPath(
    new URL("../rules/security.yml", import.meta.url)
);

/* ==========================================
   SEVERITY NORMALIZATION
========================================== */

function normalizeSeverity(
    severity?: string
): FindingSeverity {

    switch (severity?.toUpperCase()) {

        case "CRITICAL":
            return "CRITICAL";

        case "ERROR":
        case "HIGH":
            return "HIGH";

        case "WARNING":
        case "MEDIUM":
            return "MEDIUM";

        case "LOW":
            return "LOW";

        case "INFO":
        default:
            return "INFO";
    }
}

/* ==========================================
   SEMGREP ADAPTER
========================================== */

export class SemgrepAdapter implements ScannerAdapter {

    readonly name = "SEMGREP" as const;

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
                "semgrep",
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
                "Semgrep requires a prepared local workspace"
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
                "Semgrep workspace must be a directory"
            );
        }

        /* ==================================
           VALIDATE RULE CONFIGURATION
        ================================== */

        const rulesStats = await stat(RULES_PATH);

        if (!rulesStats.isFile()) {
            throw new Error(
                "Semgrep rule configuration is invalid"
            );
        }

        /* ==================================
           TEMPORARY REPORT DIRECTORY
        ================================== */

        const tempDirectory = await mkdtemp(
            join(tmpdir(), "scanner-semgrep-")
        );

        const reportPath = join(
            tempDirectory,
            "report.json"
        );

        try {

            /* ==============================
               EXECUTE SEMGREP
            ============================== */

            const exitCode = await new Promise<number>(
                (resolve, reject) => {

                    const child = spawn(
                        "semgrep",
                        [
                            "scan",

                            "--config",
                            RULES_PATH,

                            "--no-rewrite-rule-ids",

                            "--metrics=off",
                            "--disable-version-check",
                            "--no-git-ignore",

                            "--exclude",
                            "node_modules",

                            "--exclude",
                            ".next",

                            "--exclude",
                            "dist",

                            "--exclude",
                            ".git",

                            "--json",

                            "--output",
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
                                        `Semgrep terminated by ${signal}`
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

            if (exitCode !== 0) {

                return {
                    scanner: this.name,
                    success: false,
                    findings: [],
                    startedAt,
                    finishedAt: new Date(),
                    exitCode,
                    errorMessage:
                        `Semgrep exited with code ${exitCode}`,
                };
            }

            /* ==============================
               READ JSON REPORT
            ============================== */

            let report: SemgrepReport;

            try {

                report = JSON.parse(
                    await readFile(reportPath, "utf8")
                ) as SemgrepReport;

            } catch {

                throw new Error(
                    "Semgrep report is missing or invalid"
                );
            }

            /* ==============================
               VALIDATE REPORT STRUCTURE
            ============================== */

            if (
                !report ||
                typeof report !== "object" ||
                !Array.isArray(report.results) ||
                !Array.isArray(report.errors)
            ) {
                throw new Error(
                    "Invalid Semgrep report format"
                );
            }

            /* ==============================
               NORMALIZE FINDINGS
            ============================== */

            const findings: NormalizedFinding[] =
                report.results.map((result) => {

                    const ruleId =
                        result.check_id ??
                        "unknown-semgrep-rule";

                    const metadata =
                        result.extra?.metadata;

                    return {

                        title: ruleId,

                        description:
                            result.extra?.message ??
                            "Semgrep detected a security issue.",

                        severity: normalizeSeverity(
                            result.extra?.severity
                        ),

                        ruleId,

                        filePath: result.path,

                        line: result.start?.line,

                        recommendation:
                            metadata?.recommendation ??
                            result.extra?.fix ??
                            "Review the detected code pattern.",

                        rawData: {
                            category: metadata?.category,
                            technology: metadata?.technology,
                            cwe: metadata?.cwe,
                            engine: result.extra?.engine_kind,
                            originalSeverity:
                                result.extra?.severity,
                            startColumn: result.start?.col,
                            endLine: result.end?.line,
                            endColumn: result.end?.col,
                        },
                    };
                });

            /* ==============================
               RETURN SCAN RESULT
            ============================== */

            const hasErrors = report.errors.length > 0;

            return {
                scanner: this.name,
                success: !hasErrors,
                findings,
                startedAt,
                finishedAt: new Date(),
                exitCode,

                ...(hasErrors
                    ? {
                        errorMessage:
                            `Semgrep reported ${report.errors.length} scan error(s)`,
                    }
                    : {}),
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