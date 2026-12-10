import { spawn } from "node:child_process";

import {
    mkdtemp,
    readFile,
    realpath,
    stat,
    rm,
} from "node:fs/promises";

import { tmpdir } from "node:os";
import { join, relative, isAbsolute } from "node:path";

import type {
    ScannerAdapter,
    ScannerContext,
    ScannerResult,
    ScanTargetType,
    NormalizedFinding,
} from "@repo/scanner-contracts";

const SCAN_TIMEOUT_MS = 300_000;

export class ClamavAdapter implements ScannerAdapter {
    readonly name = "CLAMAV" as const;

    readonly supportedTargets: readonly ScanTargetType[] = [
        "LOCAL_DIRECTORY",
        "GIT_REPOSITORY",
    ];

    /* ==========================================
       AVAILABILITY CHECK
    ========================================== */

    async isAvailable(): Promise<boolean> {
        return new Promise((resolve) => {
            const child = spawn(
                "clamscan",
                ["--version"],
                {
                    stdio: "ignore",
                    timeout: 10_000,
                }
            );

            child.once("error", () => resolve(false));

            child.once("close", (code) => {
                resolve(code === 0);
            });
        });
    }

    /* ==========================================
       EXECUTE SCAN
    ========================================== */

    async execute(
        context: ScannerContext
    ): Promise<ScannerResult> {
        const startedAt = new Date();

        let tempDirectory: string | undefined;
        let exitCode: number | undefined;

        try {
            const workspacePath = await realpath(
                context.workspacePath ??
                context.target.location
            );

            const workspaceStat = await stat(workspacePath);

            if (!workspaceStat.isDirectory()) {
                throw new Error(
                    "ClamAV workspace must be a directory"
                );
            }

            /* ==========================================
               PREPARE TEMPORARY REPORT
            ========================================== */

            tempDirectory = await mkdtemp(
                join(tmpdir(), "scanner-clamav-")
            );

            const reportPath = join(
                tempDirectory,
                "report.txt"
            );

            /* ==========================================
               RUN CLAMAV
            ========================================== */

            exitCode = await this.runScan(
                workspacePath,
                reportPath
            );

            /* ==========================================
               VALIDATE EXIT CODE
            ========================================== */

            if (exitCode !== 0 && exitCode !== 1) {
                throw new Error(
                    `ClamAV exited with code ${exitCode}`
                );
            }

            /* ==========================================
               READ AND NORMALIZE FINDINGS
            ========================================== */

            const report = await readFile(
                reportPath,
                "utf8"
            );

            const findings = this.parseReport(
                report,
                workspacePath
            );

            if (exitCode === 1 && findings.length === 0) {
                throw new Error(
                    "ClamAV reported detections but no findings could be parsed"
                );
            }

            if (exitCode === 0 && findings.length > 0) {
                throw new Error(
                    "ClamAV report conflicts with its exit code"
                );
            }

            return {
                scanner: this.name,
                success: true,
                findings,
                startedAt,
                finishedAt: new Date(),
                exitCode,
            };
        } catch (error) {
            return {
                scanner: this.name,
                success: false,
                findings: [],
                startedAt,
                finishedAt: new Date(),
                exitCode,
                errorMessage:
                    error instanceof Error
                        ? error.message
                        : String(error),
            };
        } finally {
            if (tempDirectory) {
                await rm(tempDirectory, {
                    recursive: true,
                    force: true,
                }).catch(() => undefined);
            }
        }
    }

    /* ==========================================
       CLI EXECUTION
    ========================================== */

    private runScan(
        workspacePath: string,
        reportPath: string
    ): Promise<number> {
        return new Promise((resolve, reject) => {
            const child = spawn(
                "clamscan",
                [
                    "--recursive=yes",
                    "--infected",
                    "--no-summary",
                    "--follow-dir-symlinks=0",
                    "--follow-file-symlinks=0",
                    `--log=${reportPath}`,
                    workspacePath,
                ],
                {
                    stdio: "ignore",
                    timeout: SCAN_TIMEOUT_MS,
                }
            );

            child.once("error", reject);

            child.once("close", (code, signal) => {
                if (signal) {
                    reject(
                        new Error(
                            `ClamAV terminated by signal ${signal}`
                        )
                    );

                    return;
                }

                if (code === null) {
                    reject(
                        new Error(
                            "ClamAV exited without an exit code"
                        )
                    );

                    return;
                }

                resolve(code);
            });
        });
    }

    /* ==========================================
       REPORT NORMALIZATION
    ========================================== */

    private parseReport(
        report: string,
        workspacePath: string
    ): NormalizedFinding[] {
        const findings: NormalizedFinding[] = [];

        for (const line of report.split(/\r?\n/)) {
            const match = line.match(
                /^(.+):\s+(.+?)\s+FOUND\s*$/
            );

            if (!match) {
                continue;
            }

            const detectedPath = match[1].trim();
            const signature = match[2].trim();

            const filePath = isAbsolute(detectedPath)
                ? relative(workspacePath, detectedPath)
                : detectedPath;

            findings.push({
                title: signature,

                description:
                    `ClamAV detected the signature "${signature}".`,

                severity: "HIGH",

                ruleId: signature,

                filePath,

                recommendation:
                    "Investigate and isolate the detected file. Verify its origin before further use.",

                rawData: {
                    signature,
                    detectionType: "MALWARE_SIGNATURE",
                },
            });
        }

        return findings;
    }
}