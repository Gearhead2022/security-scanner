
import "dotenv/config";
import { Redis } from "ioredis";

const redisHost = process.env.REDIS_HOST ?? "127.0.0.1";
const redisPort = Number(process.env.REDIS_PORT ?? 6380);

if (
    !Number.isInteger(redisPort) ||
    redisPort < 1 ||
    redisPort > 65535
) {
    throw new Error("Invalid REDIS_PORT");
}

export const redisConnection = new Redis({
    host: redisHost,
    port: redisPort,
    maxRetriesPerRequest: null,
    enableReadyCheck: true,
    lazyConnect: true,
});

redisConnection.on("error", (error: Error) => {
    console.error("[REDIS] Connection error:", error.message);
});
