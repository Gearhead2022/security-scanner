import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
    mkdtemp,
    readFile,
    rm,
    chmod,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import type {
    ScannerAdapter,
    ScannerContext,
    ScannerResult,
    ScanTargetType,
    NormalizedFinding,
    FindingSeverity,
} from "@repo/scanner-contracts";

/* ==========================================
   CONFIGURATION
========================================== */

const ZAP_IMAGE = "ghcr.io/zaproxy/zaproxy:stable";

const SCAN_TIMEOUT = 600_000;

// Initial integration is restricted to our
// explicitly authorized local test application.
const ALLOWED_ORIGINS = new Set([
    "http://127.0.0.1:8088",
]);

/* ==========================================
   REPORT TYPES
========================================== */

interface ZapInstance {
    uri?: string;
    method?: string;
    param?: string;
    evidence?: string;
    otherinfo?: string;
}

interface ZapAlert {
    pluginid?: string;
    alertRef?: string;
    alert?: string;
    name?: string;
    riskcode?: string;
    confidence?: string;
    riskdesc?: string;
    desc?: string;
    solution?: string;
    reference?: string;
    cweid?: string;
    wascid?: string;
    count?: string;
    instances?: ZapInstance[];
}

interface ZapSite {
    "@name": string;
    alerts: ZapAlert[];
}

interface ZapReport {
    "@programName": string;
    "@version"?: string;
    site: ZapSite[];
}

/* ==========================================
   SEVERITY MAPPING
========================================== */

function mapSeverity(
    riskCode?: string
): FindingSeverity {
    switch (String(riskCode)) {
        case "3":
            return "HIGH";

        case "2":
            return "MEDIUM";

        case "1":
            return "LOW";

        case "0":
        default:
            return "INFO";
    }
}

/* ==========================================
   HTML TO PLAIN TEXT
========================================== */

function toPlainText(
    value?: string
): string | undefined {
    if (!value) return undefined;

    return value
        .replace(/<\/p>/gi, "\n\n")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/li>/gi, "\n")
        .replace(/<[^>]*>/g, "")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .trim();
}

/* ==========================================
   DOCKER COMMAND EXECUTION
========================================== */

function runDocker(
    args: string[],
    timeout: number
): Promise<number> {
    return new Promise((resolve, reject) => {
        const child = spawn("docker", args, {
            stdio: "ignore",
            timeout,
            killSignal: "SIGKILL",
        });

        child.once("error", reject);

        child.once("close", (code, signal) => {
            if (signal || code === null) {
                reject(
                    new Error(
                        `Docker process terminated: ${signal ?? "unknown"
                        }`
                    )
                );

                return;
            }

            resolve(code);
        });
    });
}

/* ==========================================
   TARGET VALIDATION
========================================== */

function validateTarget(location: string): URL {
    const target = new URL(location);

    if (
        target.protocol !== "http:" &&
        target.protocol !== "https:"
    ) {
        throw new Error(
            "ZAP requires an HTTP or HTTPS target"
        );
    }

    if (target.username || target.password) {
        throw new Error(
            "Credentials in target URLs are not allowed"
        );
    }

    if (!ALLOWED_ORIGINS.has(target.origin)) {
        throw new Error(
            `ZAP target is not authorized: ${target.origin}`
        );
    }

    return target;
}

/* ==========================================
   REPORT NORMALIZATION
========================================== */

function normalizeReport(
    report: ZapReport,
    target: URL
): NormalizedFinding[] {
    if (
        report["@programName"] !== "ZAP" ||
        !Array.isArray(report.site) ||
        report.site.length === 0
    ) {
        throw new Error("Invalid ZAP report");
    }

    const findings: NormalizedFinding[] = [];
    const seen = new Set<string>();

    for (const site of report.site) {
        const siteOrigin = new URL(
            site["@name"]
        ).origin;

        if (siteOrigin !== target.origin) {
            throw new Error(
                `Unexpected site in ZAP report: ${siteOrigin}`
            );
        }

        if (!Array.isArray(site.alerts)) {
            throw new Error(
                "Invalid ZAP alerts structure"
            );
        }

        for (const alert of site.alerts) {
            const ruleId =
                alert.alertRef ?? alert.pluginid;

            const title =
                alert.name ?? alert.alert;

            if (!ruleId || !title) {
                throw new Error(
                    "ZAP alert is missing required fields"
                );
            }

            const key = `${siteOrigin}:${ruleId}`;

            if (seen.has(key)) continue;

            seen.add(key);

            const instances = (
                alert.instances ?? []
            ).map((instance) => ({
                uri: instance.uri,
                method: instance.method,
                param: instance.param,
            }));

            findings.push({
                title,

                ruleId,

                severity: mapSeverity(
                    alert.riskcode
                ),

                description: toPlainText(
                    alert.desc
                ),

                recommendation: toPlainText(
                    alert.solution
                ),

                rawData: {
                    site: site["@name"],

                    pluginId: alert.pluginid,

                    alertRef: alert.alertRef,

                    riskCode: alert.riskcode,

                    riskDescription: alert.riskdesc,

                    confidence: alert.confidence,

                    cweId: alert.cweid,

                    wascId: alert.wascid,

                    reference: toPlainText(
                        alert.reference
                    ),

                    instanceCount: instances.length,

                    instances,
                },
            });
        }
    }

    return findings;
}

/* ==========================================
   OWASP ZAP ADAPTER
========================================== */

export class OwaspZapAdapter
    implements ScannerAdapter {
    readonly name = "OWASP_ZAP" as const;

    readonly supportedTargets:
        readonly ScanTargetType[] = [
            "WEB_APPLICATION",
        ];

    /* ======================================
       AVAILABILITY CHECK
    ====================================== */

    async isAvailable(): Promise<boolean> {
        try {
            const exitCode = await runDocker(
                ["image", "inspect", ZAP_IMAGE],
                10_000
            );

            return exitCode === 0;
        } catch {
            return false;
        }
    }

    /* ======================================
       EXECUTE SCAN
    ====================================== */

    async execute(
        context: ScannerContext
    ): Promise<ScannerResult> {
        const startedAt = new Date();

        let reportDirectory: string | undefined;
        let containerName: string | undefined;
        let exitCode: number | undefined;

        try {
            if (
                context.target.type !==
                "WEB_APPLICATION"
            ) {
                throw new Error(
                    "Unsupported ZAP target type"
                );
            }

            const target = validateTarget(
                context.target.location
            );

            reportDirectory = await mkdtemp(
                join(tmpdir(), "scanner-zap-")
            );

            // The local WSL user and ZAP container
            // use UID/GID 1000 in our test setup.
            await chmod(reportDirectory, 0o700);

            const reportPath = join(
                reportDirectory,
                "zap-report.json"
            );

            containerName =
                `security-scanner-zap-${randomUUID()}`;

            exitCode = await runDocker(
                [
                    "run",
                    "--rm",

                    "--name",
                    containerName,

                    "--pull",
                    "never",

                    "--network",
                    "host",

                    "--memory",
                    "3g",

                    "--cpus",
                    "2",

                    "-v",
                    `${reportDirectory}:/zap/wrk:rw`,

                    ZAP_IMAGE,

                    "zap-baseline.py",

                    "-t",
                    target.href,

                    "-m",
                    "1",

                    "-T",
                    "5",

                    "-J",
                    "zap-report.json",
                ],
                SCAN_TIMEOUT
            );

            if (![0, 1, 2].includes(exitCode)) {
                throw new Error(
                    `ZAP exited with code ${exitCode}`
                );
            }

            const content = await readFile(
                reportPath,
                "utf8"
            );

            const report = JSON.parse(
                content
            ) as ZapReport;

            const findings = normalizeReport(
                report,
                target
            );

            if (
                exitCode !== 0 &&
                findings.length === 0
            ) {
                throw new Error(
                    "ZAP reported warnings or failures without findings"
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
            if (containerName) {
                await runDocker(
                    ["rm", "-f", containerName],
                    15_000
                ).catch(() => undefined);
            }

            if (reportDirectory) {
                await rm(reportDirectory, {
                    recursive: true,
                    force: true,
                }).catch(() => undefined);
            }
        }
    }
}