
import type { ScannerResult } from "@repo/scanner-contracts";
import { Prisma } from "@repo/database";
import { prisma } from "../config/database.js";

export async function saveScannerResults(
    scanJobId: string,
    results: ScannerResult[]
) {
    const startedAt = Date.now();

    const savedResults = await prisma.$transaction(async (tx) => {
        const savedExecutions = [];

        for (const result of results) {
            const execution = await tx.scannerExecution.upsert({
                where: {
                    scanJobId_scanner: {
                        scanJobId,
                        scanner: result.scanner,
                    },
                },
                create: {
                    scanJobId,
                    scanner: result.scanner,
                    status: result.success ? "COMPLETED" : "FAILED",
                    startedAt: result.startedAt,
                    finishedAt: result.finishedAt,
                    exitCode: result.exitCode ?? null,
                    errorMessage: result.errorMessage ?? null,
                },
                update: {
                    status: result.success ? "COMPLETED" : "FAILED",
                    startedAt: result.startedAt,
                    finishedAt: result.finishedAt,
                    exitCode: result.exitCode ?? null,
                    errorMessage: result.errorMessage ?? null,
                },
            });

            await tx.finding.deleteMany({
                where: {
                    scannerExecutionId: execution.id,
                },
            });

            if (result.findings.length > 0) {
                await tx.finding.createMany({
                    data: result.findings.map((finding) => ({
                        scannerExecutionId: execution.id,
                        severity: finding.severity,
                        title: finding.title,
                        description: finding.description ?? null,
                        ruleId: finding.ruleId ?? null,
                        filePath: finding.filePath ?? null,
                        lineNumber: finding.line ?? null,
                        remediation: finding.recommendation ?? null,
                        ...(finding.rawData === undefined
                            ? {}
                            : {
                                metadata: JSON.parse(
                                    JSON.stringify(finding.rawData)
                                ) as Prisma.InputJsonValue,
                            }),
                    })),
                });
            }

            savedExecutions.push(execution);
        }

        return savedExecutions;
    },
        {
            maxWait: 10_000,
            timeout: 60_000,
        }
    );

    console.info("[SCAN PERSISTENCE] Completed", {
        scanJobId,
        scannerCount: results.length,
        findingCount: results.reduce(
            (total, result) => total + result.findings.length,
            0
        ),
        durationMs: Date.now() - startedAt,
    });

    return savedResults;
}
