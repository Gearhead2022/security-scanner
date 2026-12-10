
import { Queue } from "bullmq";
import { Redis } from "ioredis";

export const SCAN_QUEUE_NAME = "security-scans";

export interface ScanQueueJobData {
    scanJobId: string;
    targetId: string;
}

const redisHost = process.env.REDIS_HOST ?? "127.0.0.1";
const redisPort = Number(process.env.REDIS_PORT ?? 6380);

// API producer: use bounded retries
const connection = new Redis({
    host: redisHost,
    port: redisPort,
    maxRetriesPerRequest: 1,
    enableReadyCheck: true,
    connectTimeout: 5000,
    retryStrategy: (times) =>
        times <= 3 ? Math.min(times * 500, 1500) : null,
});

connection.on("error", (error: Error) => {
    console.error("[SCAN QUEUE] Redis error:", error.message);
});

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
