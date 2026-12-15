

import type { PrismaClient } from "@repo/database";
import type { Queue } from "bullmq";

import type {
    ScanQueueJobData,
} from "../../queues/scan.queue.js";

import {
    scanRecoveryResultSchema,
} from "./scan-job-recovery.schema.js";

// ==========================================
// RECOVERY CONFIGURATION
// ==========================================

const RECOVERABLE_STATUSES: Array<
    "PENDING" | "QUEUED" | "RUNNING"
> = [
        "PENDING",
        "QUEUED",
        "RUNNING",
    ];


const RECOVERY_BATCH_SIZE = 100;

function parseQueueTimestamp(
    timestamp: number | undefined
): Date | null {
    if (
        typeof timestamp !== "number" ||
        !Number.isFinite(timestamp) ||
        timestamp <= 0
    ) {
        return null;
    }

    const date = new Date(timestamp);

    return Number.isNaN(date.getTime())
        ? null
        : date;
}

// ==========================================
// RECOVERY TYPES
// ==========================================

export type RecoveryDependencies = {
    prisma: Pick<
        PrismaClient,
        "scanJob" |
        "scannerExecution" |
        "$transaction"
    >;

    scanQueue: Pick<
        Queue<ScanQueueJobData>,
        "getJob"
    >;
};

export type RecoveryDetail = {
    scanJobId: string;
    databaseStatus: string;
    queueState: string;
    action: string;
    reason?: string;
};

export type RecoverySummary = {
    checked: number;
    recoveredCompleted: number;
    recoveredPartial: number;
    recoveredFailed: number;
    missing: number;
    inconsistent: number;
    unchanged: number;
    details: RecoveryDetail[];
};

// ==========================================
// RECONCILE SCAN JOBS
// ==========================================

export async function reconcileScanJobs(
    dependencies: RecoveryDependencies
): Promise<RecoverySummary> {
    const { prisma, scanQueue } = dependencies;

    const scanJobs = await prisma.scanJob.findMany({
        where: {
            status: {
                in: RECOVERABLE_STATUSES,
            },
        },

        select: {
            id: true,
            targetId: true,
            status: true,
            startedAt: true,
            finishedAt: true,
        },

        orderBy: [
            { requestedAt: "asc" },
            { id: "asc" },
        ],

        take: RECOVERY_BATCH_SIZE,
    });

    const summary: RecoverySummary = {
        checked: 0,
        recoveredCompleted: 0,
        recoveredPartial: 0,
        recoveredFailed: 0,
        missing: 0,
        inconsistent: 0,
        unchanged: 0,
        details: [],
    };

    for (const scanJob of scanJobs) {
        summary.checked++;

        const queueJob = await scanQueue.getJob(
            scanJob.id
        );

        // ==================================
        // MISSING QUEUE RECORD
        // ==================================

        if (!queueJob) {
            summary.missing++;

            summary.details.push({
                scanJobId: scanJob.id,
                databaseStatus: scanJob.status,
                queueState: "missing",
                action: "investigate",
                reason: "Queue record is unavailable",
            });

            continue;
        }

        const queueState = await queueJob.getState();

        const detail = {
            scanJobId: scanJob.id,
            databaseStatus: scanJob.status,
            queueState,
        };

        // ==================================
        // VERIFY QUEUE IDENTITY
        // ==================================

        if (
            queueJob.id !== scanJob.id ||
            queueJob.data?.scanJobId !== scanJob.id ||
            queueJob.data?.targetId !== scanJob.targetId
        ) {
            summary.inconsistent++;

            summary.details.push({
                ...detail,
                action: "investigate",
                reason: "Queue job identity mismatch",
            });

            continue;
        }

        // ==================================
        // COMPLETED QUEUE JOB
        // ==================================

        if (queueState === "completed") {
            const parsed =
                scanRecoveryResultSchema.safeParse(
                    queueJob.returnvalue
                );

            if (!parsed.success) {
                summary.inconsistent++;

                summary.details.push({
                    ...detail,
                    action: "investigate",
                    reason: "Invalid worker result",
                });

                continue;
            }

            const workerResult = parsed.data;

            if (
                workerResult.scanJobId !== scanJob.id
            ) {
                summary.inconsistent++;

                summary.details.push({
                    ...detail,
                    action: "investigate",
                    reason: "Worker result identity mismatch",
                });

                continue;
            }

            // Verify persisted results and update
            // the scan status within one transaction.

            const recovery = await prisma.$transaction(
                async (tx) => {
                    const executions =
                        await tx.scannerExecution.findMany({
                            where: {
                                scanJobId: scanJob.id,
                            },

                            select: {
                                status: true,
                            },
                        });

                    const succeeded = executions.filter(
                        (execution) =>
                            execution.status === "COMPLETED"
                    ).length;

                    const failed = executions.filter(
                        (execution) =>
                            execution.status === "FAILED"
                    ).length;

                    const hasConsistentExecutions =
                        executions.length ===
                        workerResult.scannersExecuted &&
                        succeeded === workerResult.succeeded &&
                        failed === workerResult.failed &&
                        succeeded + failed === executions.length;

                    if (!hasConsistentExecutions) {
                        return {
                            outcome: "inconsistent",
                        } as const;
                    }

                    const result =
                        await tx.scanJob.updateMany({
                            where: {
                                id: scanJob.id,
                                targetId: scanJob.targetId,
                                status: scanJob.status,
                                startedAt: scanJob.startedAt,
                                finishedAt: scanJob.finishedAt,
                            },

                            data: {
                                status: workerResult.status,
                                startedAt:
                                    scanJob.startedAt ??
                                    parseQueueTimestamp(queueJob.processedOn),

                                finishedAt:
                                    scanJob.finishedAt ??
                                    parseQueueTimestamp(queueJob.finishedOn),

                                errorMessage:
                                    workerResult.failed > 0
                                        ? `${workerResult.failed} scanner(s) failed`
                                        : null,
                            },
                        });

                    return {
                        outcome:
                            result.count === 1
                                ? "recovered"
                                : "unchanged",
                    } as const;
                }
            );

            if (recovery.outcome === "inconsistent") {
                summary.inconsistent++;

                summary.details.push({
                    ...detail,
                    action: "investigate",
                    reason: "Persisted scanner results mismatch",
                });

                continue;
            }

            if (recovery.outcome === "unchanged") {
                summary.unchanged++;

                summary.details.push({
                    ...detail,
                    action: "unchanged",
                    reason: "Database state changed during recovery",
                });

                continue;
            }

            switch (workerResult.status) {
                case "COMPLETED":
                    summary.recoveredCompleted++;
                    break;

                case "PARTIAL":
                    summary.recoveredPartial++;
                    break;

                case "FAILED":
                    summary.recoveredFailed++;
                    break;
            }

            summary.details.push({
                ...detail,
                action:
                    `recovered_${workerResult.status.toLowerCase()}`,
            });

            continue;
        }

        // ==================================
        // FAILED QUEUE JOB
        // ==================================

        if (queueState === "failed") {
            const result = await prisma.scanJob.updateMany({
                where: {
                    id: scanJob.id,
                    targetId: scanJob.targetId,
                    status: scanJob.status,
                    startedAt: scanJob.startedAt,
                    finishedAt: scanJob.finishedAt,
                },

                data: {
                    status: "FAILED",

                    finishedAt:
                        scanJob.finishedAt ??
                        parseQueueTimestamp(queueJob.finishedOn),

                    errorMessage:
                        "Scan job failed during queue processing",
                },
            });

            if (result.count === 1) {
                summary.recoveredFailed++;

                summary.details.push({
                    ...detail,
                    action: "recovered_failed",
                });
            } else {
                summary.unchanged++;

                summary.details.push({
                    ...detail,
                    action: "unchanged",
                    reason: "Database state changed during recovery",
                });
            }

            continue;
        }

        // ==================================
        // INCONSISTENT ACTIVE STATUS
        // ==================================

        if (
            scanJob.status === "RUNNING" &&
            (
                queueState === "waiting" ||
                queueState === "delayed" ||
                queueState === "prioritized"
            )
        ) {
            summary.inconsistent++;

            summary.details.push({
                ...detail,
                action: "investigate",
                reason: "Running scan is awaiting queue processing",
            });

            continue;
        }

        // ==================================
        // UNKNOWN QUEUE STATE
        // ==================================

        if (queueState === "unknown") {
            summary.inconsistent++;

            summary.details.push({
                ...detail,
                action: "investigate",
                reason: "Queue state is unknown",
            });

            continue;
        }

        summary.unchanged++;
    }

    return summary;
}
