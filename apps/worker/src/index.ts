
import "dotenv/config";

import { APP_NAME } from "@repo/shared";
import { prisma } from "./config/database.js";
import {
    scanWorker,
    connection,
} from "./workers/scan.worker.js";

async function main(): Promise<void> {
    console.log(`[${APP_NAME}] Worker initialized`);

    await prisma.$connect();
    console.log("[DATABASE] MySQL connected");

    await scanWorker.waitUntilReady();
    console.log("[SCAN WORKER] Ready to process jobs");
}

let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
    if (shuttingDown) return;
    shuttingDown = true;

    console.log(`[SCAN WORKER] Received ${signal}`);

    try {
        await scanWorker.close();
        await connection.quit();
        await prisma.$disconnect();

        console.log("[SCAN WORKER] Shutdown complete");
    } catch (error) {
        console.error("[SCAN WORKER] Shutdown failed:", error);
        process.exitCode = 1;
    } finally {
        connectionCleanup();
    }
}

function connectionCleanup(): void {
    // Worker.close() handles its BullMQ connections.
    // Prisma is disconnected separately.
}

process.once("SIGINT", () => {
    void shutdown("SIGINT");
});

process.once("SIGTERM", () => {
    void shutdown("SIGTERM");
});

main().catch(async (error: unknown) => {
    console.error("Worker initialization failed:", error);
    process.exitCode = 1;

    await scanWorker.close().catch(console.error);
    await prisma.$disconnect().catch(console.error);
});
