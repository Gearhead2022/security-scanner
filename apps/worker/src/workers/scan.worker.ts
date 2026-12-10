
import { Worker, type Job } from "bullmq";
import { Redis } from "ioredis";

import type {
    ScannerContext,
    ScannerName,
} from "@repo/scanner-contracts";

import { prisma } from "../config/database.js";
import {
    scannerRegistry,
    scannerOrchestrator,
} from "../scanners/scanner-runtime.js";
import { saveScannerResults } from "../services/scanner-persistence.service.js";

const QUEUE_NAME = "security-scans";

interface ScanJobData {
    scanJobId: string;
    targetId: string;
}

export const connection = new Redis({
    host: process.env.REDIS_HOST ?? "127.0.0.1",
    port: Number(process.env.REDIS_PORT ?? 6380),
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
});

connection.on("error", (error: Error) => {
    console.error("[WORKER REDIS ERROR]", error.message);
});

export const scanWorker = new Worker<ScanJobData>(
    QUEUE_NAME,
    async (job: Job<ScanJobData>) => {
        const { scanJobId, targetId } = job.data;

        console.log("[SCAN WORKER] Processing:", {
            jobId: job.id,
            scanJobId,
            targetId,
            attempt: job.attemptsMade + 1,
        });

        // Load the actual target from the database.
        const scanJob = await prisma.scanJob.findUnique({
            where: { id: scanJobId },
            include: { target: true },
        });

        if (!scanJob) {
            throw new Error(`Scan job not found: ${scanJobId}`);
        }

        if (scanJob.targetId !== targetId) {
            throw new Error("Scan job target mismatch");
        }

        if (!scanJob.target.isActive) {
            throw new Error("Scan target is inactive");
        }

        if (
            scanJob.status === "CANCELLED" ||
            scanJob.status === "COMPLETED"
        ) {
            console.log(
                "[SCAN WORKER] Skipping terminal scan:",
                scanJobId
            );
            return {
                success: false,
                skipped: true,
                scanJobId,
            };
        }

        if (
            scanJob.target.type !== "LOCAL_DIRECTORY" &&
            scanJob.target.type !== "WEB_APPLICATION"
        ) {
            throw new Error(
                `Unsupported scan target type: ${scanJob.target.type}`
            );
        }

        // Select registered scanners compatible with the target.
        const scanners: ScannerName[] = scannerRegistry
            .getForTarget(scanJob.target.type)
            .map((adapter) => adapter.name);

        if (scanners.length === 0) {
            throw new Error(
                `No scanner adapters configured for ${scanJob.target.type}`
            );
        }

        console.log("[SCAN WORKER] Selected scanners:", {
            scanJobId,
            targetType: scanJob.target.type,
            scanners,
        });

        await prisma.scanJob.update({
            where: { id: scanJobId },
            data: {
                status: "RUNNING",
                startedAt: new Date(),
                finishedAt: null,
                errorMessage: null,
            },
        });

        const context: ScannerContext = {
            scanJobId,

            target: {
                id: scanJob.target.id,
                type: scanJob.target.type,
                location: scanJob.target.location,
            },

            ...(scanJob.target.type === "LOCAL_DIRECTORY"
                ? {
                    workspacePath: scanJob.target.location,
                }
                : {}),
        };

        const results = await scannerOrchestrator.execute(
            context,
            scanners
        );

        if (results.length === 0) {
            throw new Error(
                "No scanner execution results were produced"
            );
        }

        await saveScannerResults(scanJobId, results);

        const succeeded = results.filter(
            (result) => result.success
        ).length;

        const failed = results.length - succeeded;

        const status =
            failed === 0
                ? "COMPLETED"
                : succeeded === 0
                    ? "FAILED"
                    : "PARTIAL";

        await prisma.scanJob.update({
            where: { id: scanJobId },
            data: {
                status,
                finishedAt: new Date(),
                errorMessage:
                    failed > 0
                        ? `${failed} scanner(s) failed`
                        : null,
            },
        });

        return {
            success: failed === 0,
            scanJobId,
            status,
            scannersExecuted: results.length,
            succeeded,
            failed,
        };
    },
    {
        connection,
        concurrency: 1,
    }
);

scanWorker.on("completed", (job) => {
    console.log("[SCAN WORKER] Completed:", job.id);
});

scanWorker.on("failed", (job, error) => {
    console.error("[SCAN WORKER] Failed:", {
        jobId: job?.id,
        attempt: job?.attemptsMade,
        error: error.message,
    });

    if (!job) return;

    const maxAttempts = job.opts.attempts ?? 1;

    if (job.attemptsMade < maxAttempts) {
        console.log(
            `[SCAN WORKER] Retry pending: ${job.id}`
        );
        return;
    }

    void prisma.scanJob.updateMany({
        where: {
            id: job.data.scanJobId,
            status: {
                in: ["PENDING", "QUEUED", "RUNNING"],
            },
        },
        data: {
            status: "FAILED",
            finishedAt: new Date(),
            errorMessage: error.message.slice(0, 1000),
        },
    }).catch((dbError: unknown) => {
        console.error(
            "[SCAN WORKER] Failed to persist failure:",
            dbError
        );
    });
});

scanWorker.on("error", (error) => {
    console.error("[SCAN WORKER] Error:", error);
});
