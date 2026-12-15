import { getSafeErrorDiagnostic } from "@repo/shared";

import {
    withOperationTimeout,
} from "./operation-timeout.js";

// ==========================================
// CONFIGURATION
// ==========================================

const REDIS_QUIT_TIMEOUT_MS = 5_000;

// ==========================================
// REDIS CLEANUP CONTRACT
// ==========================================

export interface RedisCleanupConnection {
    readonly status: string;

    quit: () => Promise<unknown>;

    disconnect: () => void;
}

// ==========================================
// REDIS CLEANUP
// ==========================================

export async function closeRedisConnection(
    connection: RedisCleanupConnection
): Promise<void> {
    if (connection.status === "end") {
        return;
    }

    if (connection.status !== "ready") {
        connection.disconnect();

        return;
    }

    try {
        await withOperationTimeout(
            () => connection.quit(),
            REDIS_QUIT_TIMEOUT_MS
        );
    } catch (error: unknown) {
        console.warn(
            "[WORKER LIFECYCLE] Redis graceful shutdown failed:",
            getSafeErrorDiagnostic(error)
        );

        connection.disconnect();
    }
}