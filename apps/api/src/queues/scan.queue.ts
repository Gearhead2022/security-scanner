
import { Queue } from "bullmq";
import { Redis } from "ioredis";

import { getSafeErrorDiagnostic } from "@repo/shared";

// ==========================================
// QUEUE CONTRACT
// ==========================================

export const SCAN_QUEUE_NAME = "security-scans";

export interface ScanQueueJobData {
    scanJobId: string;
    targetId: string;
}

// ==========================================
// REDIS CONFIGURATION
// ==========================================

const redisHost =
    process.env.REDIS_HOST ?? "127.0.0.1";

const redisPort =
    Number(process.env.REDIS_PORT ?? 6380);

// ==========================================
// API PRODUCER CONNECTION
// ==========================================

const connection = new Redis({
    host: redisHost,
    port: redisPort,

    // Keep individual command retries bounded.
    maxRetriesPerRequest: 1,

    enableReadyCheck: true,

    // Do not buffer commands while disconnected.
    enableOfflineQueue: false,

    connectTimeout: 5000,

    // Continue reconnecting with capped backoff.
    retryStrategy: (times) =>
        Math.min(times * 500, 5000),
});

// ==========================================
// REDIS CONNECTION ERROR HANDLING
// ==========================================

connection.on("error", (error: Error) => {
    console.error(
        "[SCAN QUEUE] Redis error:",
        getSafeErrorDiagnostic(error)
    );
});

// ==========================================
// SCAN QUEUE
// ==========================================

export const scanQueue = new Queue<ScanQueueJobData>(
    SCAN_QUEUE_NAME,
    {
        connection,

        defaultJobOptions: {
            attempts: 3,

            backoff: {
                type: "exponential",
                delay: 5000,
            },

            // Prevent exception stack trace retention.
            stackTraceLimit: 0,

            removeOnComplete: {
                age: 86400,
                count: 1000,
            },

            removeOnFail: {
                age: 604800,
                count: 5000,
            },
        },
    }
);

// ==========================================
// QUEUE ERROR HANDLING
// ==========================================

scanQueue.on("error", (error: Error) => {
    console.error(
        "[SCAN QUEUE] Queue error:",
        getSafeErrorDiagnostic(error)
    );
});
