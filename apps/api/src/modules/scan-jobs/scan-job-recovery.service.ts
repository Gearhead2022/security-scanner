
import { prisma } from "../../config/database.js";
import { scanQueue } from "../../queues/scan.queue.js";

export async function reconcileScanJobsService() {
    const scanJobs = await prisma.scanJob.findMany({
        where: {
            status: {
                in: ["PENDING", "RUNNING"],
            },
        },
        orderBy: {
            requestedAt: "asc",
        },
        take: 100,
    });

    const summary = {
        checked: 0,
        recoveredCompleted: 0,
        recoveredFailed: 0,
        missing: 0,
        inconsistent: 0,
        unchanged: 0,
        details: [] as Array<{
            scanJobId: string;
            databaseStatus: string;
            queueState: string;
            action: string;
        }>,
    };

    for (const scanJob of scanJobs) {
        summary.checked++;

        const queueJob = await scanQueue.getJob(scanJob.id);

        if (!queueJob) {
            summary.missing++;

            summary.details.push({
                scanJobId: scanJob.id,
                databaseStatus: scanJob.status,
                queueState: "missing",
                action: "investigate",
            });

            continue;
        }

        const queueState = await queueJob.getState();

        if (queueState === "completed") {
            const result = await prisma.scanJob.updateMany({
                where: {
                    id: scanJob.id,
                    status: {
                        in: ["PENDING", "RUNNING"],
                    },
                },
                data: {
                    status: "COMPLETED",
                    startedAt:
                        scanJob.startedAt ??
                        new Date(queueJob.processedOn ?? Date.now()),
                    finishedAt: new Date(
                        queueJob.finishedOn ?? Date.now()
                    ),
                    errorMessage: null,
                },
            });

            summary.recoveredCompleted += result.count;

            summary.details.push({
                scanJobId: scanJob.id,
                databaseStatus: scanJob.status,
                queueState,
                action: "recovered_completed",
            });

            continue;
        }

        if (queueState === "failed") {
            const result = await prisma.scanJob.updateMany({
                where: {
                    id: scanJob.id,
                    status: {
                        in: ["PENDING", "RUNNING"],
                    },
                },
                data: {
                    status: "FAILED",
                    finishedAt: new Date(
                        queueJob.finishedOn ?? Date.now()
                    ),
                    errorMessage:
                        queueJob.failedReason?.slice(0, 1000) ??
                        "Scan job failed",
                },
            });

            summary.recoveredFailed += result.count;

            summary.details.push({
                scanJobId: scanJob.id,
                databaseStatus: scanJob.status,
                queueState,
                action: "recovered_failed",
            });

            continue;
        }

        if (
            scanJob.status === "RUNNING" &&
            (queueState === "waiting" ||
                queueState === "delayed")
        ) {
            summary.inconsistent++;

            summary.details.push({
                scanJobId: scanJob.id,
                databaseStatus: scanJob.status,
                queueState,
                action: "investigate",
            });

            continue;
        }

        summary.unchanged++;
    }

    return summary;
}
