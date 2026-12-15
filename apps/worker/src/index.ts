import "dotenv/config";

import {
    APP_NAME,
    getSafeErrorDiagnostic,
} from "@repo/shared";

import {
    createCleanupCoordinator,
    type CleanupCoordinator,
} from "./lifecycle/worker-lifecycle.js";

import {
    closeRedisConnection,
} from "./lifecycle/redis-cleanup.js";

// ==========================================
// WORKER LIFECYCLE STATE
// ==========================================

let lifecycle: CleanupCoordinator | undefined;

let shutdownRequested = false;

// ==========================================
// GRACEFUL SHUTDOWN
// ==========================================

async function shutdown(reason: string): Promise<void> {
    if (shutdownRequested) return;

    shutdownRequested = true;

    console.log(`[SCAN WORKER] Shutdown requested: ${reason}`);

    if (!lifecycle) {
        return;
    }

    const result = await lifecycle.cleanup();

    if (!result.success) {
        process.exitCode = 1;

        console.error(
            "[SCAN WORKER] Shutdown completed with errors:",
            {
                completed: result.completed,
                failed: result.failed,
            }
        );

        return;
    }

    console.log("[SCAN WORKER] Shutdown complete");
}

// ==========================================
// WORKER INITIALIZATION
// ==========================================

async function main(): Promise<void> {
    const { prisma } = await import(
        "./config/database.js"
    );

    // Register database cleanup before initializing
    // the worker and its Redis resources.
    lifecycle = createCleanupCoordinator([
        {
            name: "database",
            execute: () => prisma.$disconnect(),
        },
    ]);

    if (shutdownRequested) {
        await lifecycle.cleanup();
        return;
    }

    await prisma.$connect();

    console.log("[DATABASE] MySQL connected");

    if (shutdownRequested) {
        await lifecycle.cleanup();
        return;
    }

    const {
        scanWorker,
        connection,
        pendingFailurePersistence,
    } = await import("./workers/scan.worker.js");

    let workerClosed = false;
    let persistenceDrained = false;

    lifecycle = createCleanupCoordinator([
        {
            name: "worker",
            execute: async () => {
                await scanWorker.close();

                workerClosed = true;
            },
        },
        {
            name: "persistence",
            execute: async () => {
                if (!workerClosed) {
                    throw new Error(
                        "Worker closure was not confirmed"
                    );
                }

                await pendingFailurePersistence.drain();

                persistenceDrained = true;
            },
        },
        {
            name: "redis",
            execute: async () => {
                if (!workerClosed) {
                    throw new Error(
                        "Worker closure was not confirmed"
                    );
                }

                await closeRedisConnection(connection);
            },
        },
        {
            name: "database",
            execute: async () => {
                if (!workerClosed || !persistenceDrained) {
                    throw new Error(
                        "Worker persistence cleanup was not confirmed"
                    );
                }

                await prisma.$disconnect();
            },
        },
    ]);

    if (shutdownRequested) {
        const result = await lifecycle.cleanup();

        if (!result.success) {
            process.exitCode = 1;
        }

        return;
    }

    await scanWorker.waitUntilReady();

    if (shutdownRequested) {
        return;
    }

    console.log(`[${APP_NAME}] Worker initialized`);

    const running = scanWorker.run();

    console.log("[SCAN WORKER] Ready to process jobs");

    await running;

    if (!shutdownRequested) {
        throw new Error(
            "Worker stopped unexpectedly"
        );
    }
}

// ==========================================
// PROCESS SIGNAL HANDLERS
// ==========================================

process.on("SIGINT", () => {
    void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
});

// ==========================================
// START WORKER
// ==========================================

void main().catch(async (error: unknown) => {
    if (!shutdownRequested) {
        console.error(
            "[SCAN WORKER] Worker execution failed:",
            getSafeErrorDiagnostic(error)
        );

        process.exitCode = 1;

        await shutdown("WORKER_FAILURE");

        return;
    }

    if (lifecycle) {
        const result = await lifecycle.cleanup();

        if (!result.success) {
            process.exitCode = 1;
        }
    }
});