import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, realpath, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type {
    ScannerAdapter,
    ScannerContext,
    ScannerResult,
    NormalizedFinding,
} from "@repo/scanner-contracts";

interface GitleaksFinding {
    Description?: string;
    RuleID?: string;
    File?: string;
    StartLine?: number;
    Commit?: string;
    Fingerprint?: string;
}

export class GitleaksAdapter implements ScannerAdapter {
    readonly name = "GITLEAKS" as const;

    readonly supportedTargets = [
        "GIT_REPOSITORY",
        "LOCAL_DIRECTORY",
    ] as const;

    async isAvailable(): Promise<boolean> {
        return new Promise((resolve) => {
            const child = spawn("gitleaks", ["detect", "--help"], {
                stdio: "ignore",
                timeout: 5000,
            });

            child.once("error", () => resolve(false));
            child.once("close", (code) => resolve(code === 0));
        });
    }

    async execute(context: ScannerContext): Promise<ScannerResult> {
        const startedAt = new Date();

        if (!context.workspacePath) {
            throw new Error("Gitleaks requires a prepared local workspace");
        }

        const workspacePath = await realpath(context.workspacePath);

        if (!(await stat(workspacePath)).isDirectory()) {
            throw new Error("Gitleaks workspace must be a directory");
        }

        const tempDirectory = await mkdtemp(
            join(tmpdir(), "scanner-gitleaks-")
        );

        const reportPath = join(tempDirectory, "report.json");

        try {
            const exitCode = await new Promise<number>((resolve, reject) => {
                const child = spawn(
                    "gitleaks",
                    [
                        "detect",
                        "--source",
                        workspacePath,
                        "--no-git",
                        "--report-format",
                        "json",
                        "--report-path",
                        reportPath,
                        "--no-banner",
                        "--redact",
                    ],
                    {
                        stdio: "ignore",
                        timeout: 120_000,
                    }
                );

                child.once("error", reject);

                child.once("close", (code, signal) => {
                    if (signal) {
                        reject(new Error(`Gitleaks terminated by ${signal}`));
                        return;
                    }

                    resolve(code ?? -1);
                });
            });

            if (exitCode !== 0 && exitCode !== 1) {
                return {
                    scanner: this.name,
                    success: false,
                    findings: [],
                    startedAt,
                    finishedAt: new Date(),
                    exitCode,
                    errorMessage: `Gitleaks exited with code ${exitCode}`,
                };
            }

            let report: unknown;

            try {
                report = JSON.parse(await readFile(reportPath, "utf8"));
            } catch {
                if (exitCode === 0) {
                    report = [];
                } else {
                    throw new Error("Gitleaks report is missing or invalid");
                }
            }

            if (!Array.isArray(report)) {
                throw new Error("Invalid Gitleaks report format");
            }

            const findings: NormalizedFinding[] = (
                report as GitleaksFinding[]
            ).map((finding) => ({
                title: finding.Description ?? "Potential exposed secret",
                description: "Potential secret detected by Gitleaks",
                severity: "HIGH",
                ruleId: finding.RuleID,
                filePath: finding.File,
                line: finding.StartLine,
                recommendation:
                    "Review and rotate exposed credentials, then remove them from source.",
                rawData: {
                    commit: finding.Commit,
                    fingerprint: finding.Fingerprint,
                },
            }));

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