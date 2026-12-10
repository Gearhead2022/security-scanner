import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, realpath, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type {
    ScannerAdapter,
    ScannerContext,
    ScannerResult,
    NormalizedFinding,
    FindingSeverity,
} from "@repo/scanner-contracts";

import { setTimeout as delay } from "node:timers/promises";

interface TrivyVulnerability {
    VulnerabilityID?: string;
    PkgName?: string;
    InstalledVersion?: string;
    FixedVersion?: string;
    Title?: string;
    Description?: string;
    Severity?: string;
    PrimaryURL?: string;
}

interface TrivyTargetResult {
    Target?: string;
    Type?: string;
    Vulnerabilities?: TrivyVulnerability[] | null;
}

interface TrivyReport {
    Results?: TrivyTargetResult[] | null;
}

const SEVERITIES = new Set<FindingSeverity>([
    "CRITICAL",
    "HIGH",
    "MEDIUM",
    "LOW",
    "INFO",
]);

const AVAILABILITY_TIMEOUT_MS = 15_000;
const AVAILABILITY_MAX_ATTEMPTS = 2;
const AVAILABILITY_RETRY_DELAY_MS = 1_000;

function normalizeSeverity(
    severity?: string
): FindingSeverity {
    const normalized = severity?.toUpperCase();

    if (
        normalized &&
        SEVERITIES.has(normalized as FindingSeverity)
    ) {
        return normalized as FindingSeverity;
    }

    return "INFO";
}

export class TrivyAdapter implements ScannerAdapter {
    readonly name = "TRIVY" as const;

    readonly supportedTargets = [
        "LOCAL_DIRECTORY",
        "GIT_REPOSITORY",
    ] as const;

    async isAvailable(): Promise<boolean> {
        for (
            let attempt = 1;
            attempt <= AVAILABILITY_MAX_ATTEMPTS;
            attempt++
        ) {
            const result = await this.checkAvailability();

            if (result.available) {
                return true;
            }

            console.warn("[TRIVY] Availability check failed", {
                attempt,
                maxAttempts: AVAILABILITY_MAX_ATTEMPTS,
                reason: result.reason,
                durationMs: result.durationMs,
            });

            // Permanent executable errors should not be retried.
            if (!result.retryable) {
                return false;
            }

            if (attempt < AVAILABILITY_MAX_ATTEMPTS) {
                await delay(AVAILABILITY_RETRY_DELAY_MS);
            }
        }

        return false;
    }

    private async checkAvailability(): Promise<{
        available: boolean;
        retryable: boolean;
        reason?: string;
        durationMs: number;
    }> {
        const startedAt = Date.now();

        return new Promise((resolve) => {
            const child = spawn("trivy", ["--version"], {
                stdio: "ignore",
                timeout: AVAILABILITY_TIMEOUT_MS,
                killSignal: "SIGKILL",
            });

            child.once("error", (error: NodeJS.ErrnoException) => {
                const permanentError =
                    error.code === "ENOENT" ||
                    error.code === "EACCES";

                resolve({
                    available: false,
                    retryable: !permanentError,
                    reason: error.code
                        ? `${error.code}: ${error.message}`
                        : error.message,
                    durationMs: Date.now() - startedAt,
                });
            });

            child.once("close", (code, signal) => {
                const available = code === 0 && signal === null;

                resolve({
                    available,
                    retryable: !available,
                    reason: available
                        ? undefined
                        : signal
                            ? `Process terminated by ${signal}`
                            : `Process exited with code ${code}`,
                    durationMs: Date.now() - startedAt,
                });
            });
        });
    }

    async execute(context: ScannerContext): Promise<ScannerResult> {
        const startedAt = new Date();

        if (!context.workspacePath) {
            throw new Error("Trivy requires a prepared local workspace");
        }

        const workspacePath = await realpath(context.workspacePath);

        if (!(await stat(workspacePath)).isDirectory()) {
            throw new Error("Trivy workspace must be a directory");
        }

        const tempDirectory = await mkdtemp(
            join(tmpdir(), "scanner-trivy-")
        );

        const reportPath = join(tempDirectory, "report.json");

        try {
            const exitCode = await new Promise<number>(
                (resolve, reject) => {
                    const child = spawn(
                        "trivy",
                        [
                            "fs",
                            "--scanners",
                            "vuln",
                            "--format",
                            "json",
                            "--output",
                            reportPath,
                            "--skip-dirs",
                            "node_modules",
                            "--skip-dirs",
                            ".next",
                            workspacePath,
                        ],
                        {
                            stdio: "ignore",
                            timeout: 300_000,
                        }
                    );

                    child.once("error", reject);

                    child.once("close", (code, signal) => {
                        if (signal) {
                            reject(
                                new Error(
                                    `Trivy terminated by ${signal}`
                                )
                            );
                            return;
                        }

                        resolve(code ?? -1);
                    });
                }
            );

            if (exitCode !== 0) {
                return {
                    scanner: this.name,
                    success: false,
                    findings: [],
                    startedAt,
                    finishedAt: new Date(),
                    exitCode,
                    errorMessage: `Trivy exited with code ${exitCode}`,
                };
            }

            let report: TrivyReport;

            try {
                report = JSON.parse(
                    await readFile(reportPath, "utf8")
                ) as TrivyReport;
            } catch {
                throw new Error("Trivy report is missing or invalid");
            }

            if (
                !report ||
                typeof report !== "object" ||
                Array.isArray(report) ||
                (
                    report.Results != null &&
                    !Array.isArray(report.Results)
                )
            ) {
                throw new Error("Invalid Trivy report format");
            }

            const findings: NormalizedFinding[] = [];

            for (const result of report.Results ?? []) {
                if (!Array.isArray(result.Vulnerabilities)) {
                    continue;
                }

                for (const vulnerability of result.Vulnerabilities) {
                    const packageName =
                        vulnerability.PkgName ?? "Unknown package";

                    const vulnerabilityId =
                        vulnerability.VulnerabilityID ??
                        "Unknown vulnerability";

                    const installedVersion =
                        vulnerability.InstalledVersion ?? "Unknown";

                    const fixedVersion =
                        vulnerability.FixedVersion;

                    findings.push({
                        title:
                            vulnerability.Title ||
                            `${vulnerabilityId} in ${packageName}`,

                        description:
                            vulnerability.Description ||
                            `${packageName} ${installedVersion} is affected by ${vulnerabilityId}.`,

                        severity: normalizeSeverity(
                            vulnerability.Severity
                        ),

                        ruleId: vulnerabilityId,

                        filePath: result.Target,

                        recommendation: fixedVersion
                            ? `Upgrade ${packageName} to ${fixedVersion}.`
                            : "Review the vulnerability advisory and available remediation options.",

                        rawData: {
                            packageName,
                            installedVersion,
                            fixedVersion,
                            vulnerabilityId,
                            targetType: result.Type,
                            primaryUrl: vulnerability.PrimaryURL,
                        },
                    });
                }
            }

            return {
                scanner: this.name,
                success: true,
                findings,
                startedAt,
                finishedAt: new Date(),
                exitCode,
            };
        } finally {
            await rm(tempDirectory, {
                recursive: true,
                force: true,
            });
        }
    }
}