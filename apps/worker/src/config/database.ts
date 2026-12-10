
import { createPrismaClient } from "@repo/database";

const requiredEnv = [
    "DB_HOST",
    "DB_PORT",
    "DB_USER",
    "DB_PASSWORD",
    "DB_NAME",
] as const;

for (const key of requiredEnv) {
    if (!process.env[key]) {
        throw new Error(`Missing environment variable: ${key}`);
    }
}

const dbPort = Number(process.env.DB_PORT);

if (
    !Number.isInteger(dbPort) ||
    dbPort < 1 ||
    dbPort > 65535
) {
    throw new Error("Invalid DB_PORT");
}

export const prisma = createPrismaClient({
    host: process.env.DB_HOST!,
    port: dbPort,
    user: process.env.DB_USER!,
    password: process.env.DB_PASSWORD!,
    database: process.env.DB_NAME!,
});
