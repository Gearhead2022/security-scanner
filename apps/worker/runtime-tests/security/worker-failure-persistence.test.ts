import "dotenv/config";

import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";

import { Queue } from "bullmq";
import { Redis } from "ioredis";

import { getSafeErrorDiagnostic } from "@repo/shared";

// ==========================================
// TEST CONFIGURATION
// ==========================================

const QUEUE_NAME = "security-scans";

const FAILURE_MESSAGE =
    "Scan job failed during queue processing";

const TEST_TIMEOUT = 60_000;

const POLL_INTERVAL = 250;

interface ScanJobData {
    scanJobId: string;
    targetId: string;
}

// ==========================================
// CONTROLLED RUNTIME TEST
// ==========================================

test(
    "Actual worker persists sanitized queue failures",
    {
        skip:
            process.env.RUN_WORKER_RUNTIME_TEST !== "true",

        timeout: 120_000,
    },
    async () => {
        // ==================================
        // ENVIRONMENT SAFEGUARDS
        // ==================================

        assert.equal(
            process.env.DB_HOST,
            "127.0.0.1"
        );

        assert.equal(
            Number(process.env.DB_PORT),
            3310
        );

        assert.equal(
            process.env.DB_NAME,
            "security_scanner"
        );

        assert.equal(
            process.env.REDIS_HOST ?? "127.0.0.1",
            "127.0.0.1"
        );

        assert.equal(
            Number(process.env.REDIS_PORT ?? 6380),
            6380
        );

        // Load the existing database client only
        // after explicit opt-in and environment checks.

        const { prisma } = await import(
            "../../src/config/database.js"
        );

        const projectId = randomUUID();
        const targetId = randomUUID();
        const scanJobId = randomUUID();

        const redis = new Redis({
            host: "127.0.0.1",
            port: 6380,
            connectTimeout: 5000,
            maxRetriesPerRequest: 1,
            retryStrategy: () => null,
        });

        const queue = new Queue<ScanJobData>(
            QUEUE_NAME,
            {
                connection: redis,
            }
        );

        let fixturesCreated = false;
        let submissionAttempted = false;

        let connectionErrors = 0;

        redis.on("error", (error: Error) => {
            connectionErrors++;

            console.error(
                "[RUNTIME TEST] Redis error:",
                getSafeErrorDiagnostic(error)
            );
        });

        queue.on("error", (error: Error) => {
            connectionErrors++;

            console.error(
                "[RUNTIME TEST] Queue error:",
                getSafeErrorDiagnostic(error)
            );
        });

        try {
            // ==============================
            // INFRASTRUCTURE READINESS
            // ==============================

            await prisma.$connect();

            await queue.waitUntilReady();

            assert.equal(
                await redis.ping(),
                "PONG"
            );

            assert.equal(
                await queue.isPaused(),
                false
            );

            const baselineQueueCounts: Record<string, number> = {
                ...await queue.getJobCounts(
                    "waiting",
                    "active",
                    "delayed",
                    "prioritized",
                    "waiting-children",
                    "completed",
                    "failed"
                ),

                paused: await redis.llen(
                    queue.toKey("paused")
                ),
            };

            for (const state of [
                "waiting",
                "active",
                "delayed",
                "prioritized",
                "paused",
                "waiting-children",
            ]) {
                assert.equal(
                    baselineQueueCounts[state],
                    0,
                    `Queue must be idle: ${state}`
                );
            }

            const nonTerminalJobs =
                await prisma.scanJob.count({
                    where: {
                        status: {
                            in: [
                                "PENDING",
                                "QUEUED",
                                "RUNNING",
                            ],
                        },
                    },
                });

            assert.equal(nonTerminalJobs, 0);

            // ==============================
            // CAPTURE BASELINE
            // ==============================

            const baseline = {
                projects:
                    await prisma.project.count(),

                targets:
                    await prisma.scanTarget.count(),

                jobs:
                    await prisma.scanJob.count(),

                executions:
                    await prisma.scannerExecution.count(),

                findings:
                    await prisma.finding.count(),
            };

            const historicalFailedIds =
                await redis.zrange(
                    queue.toKey("failed"),
                    "0",
                    "-1"
                );

            const historicalCompletedIds =
                await redis.zrange(
                    queue.toKey("completed"),
                    "0",
                    "-1"
                );

            console.log(
                "[RUNTIME TEST] Database baseline:",
                baseline
            );

            console.log(
                "[RUNTIME TEST] Queue baseline:",
                baselineQueueCounts
            );

            console.log(
                "[RUNTIME TEST] Temporary IDs:",
                {
                    projectId,
                    targetId,
                    scanJobId,
                }
            );

            // ==============================
            // CREATE TEMPORARY FIXTURES
            // ==============================

            await prisma.$transaction([
                prisma.project.create({
                    data: {
                        id: projectId,
                        name:
                            `Runtime security test ${projectId}`,
                        description:
                            "Temporary controlled failure fixture",
                    },
                }),

                prisma.scanTarget.create({
                    data: {
                        id: targetId,
                        projectId,
                        name:
                            `Inactive test target ${targetId}`,
                        type: "LOCAL_DIRECTORY",
                        location:
                            `/nonexistent-security-test/${targetId}`,
                        isActive: false,
                    },
                }),

                prisma.scanJob.create({
                    data: {
                        id: scanJobId,
                        targetId,
                        status: "QUEUED",
                    },
                }),
            ]);

            fixturesCreated = true;

            console.log(
                "[RUNTIME TEST] Temporary fixtures created"
            );

            // ==============================
            // SUBMIT CONTROLLED FAILURE
            // ==============================

            submissionAttempted = true;

            const submittedJob = await queue.add(
                "scan",
                {
                    scanJobId,
                    targetId,
                },
                {
                    jobId: scanJobId,

                    attempts: 3,

                    backoff: {
                        type: "exponential",
                        delay: 5000,
                    },

                    stackTraceLimit: 0,

                    // Protect historical queue records.
                    removeOnFail: false,
                    removeOnComplete: false,
                }
            );

            assert.equal(
                submittedJob.id,
                scanJobId
            );

            console.log(
                "[RUNTIME TEST] Job submitted"
            );

            // ==============================
            // WAIT FOR TERMINAL FAILURE
            // ==============================

            const deadline =
                Date.now() + TEST_TIMEOUT;

            let observedAttempts = 0;

            let terminalFailureObserved = false;

            while (Date.now() < deadline) {
                const job =
                    await queue.getJob(scanJobId);

                assert.ok(job);

                const state = await job.getState();

                if (
                    job.attemptsMade >
                    observedAttempts
                ) {
                    observedAttempts =
                        job.attemptsMade;

                    console.log(
                        "[RUNTIME TEST] Attempt observed:",
                        {
                            attemptsMade:
                                observedAttempts,
                            state,
                        }
                    );
                }

                if (state === "completed") {
                    assert.fail(
                        "Inactive target unexpectedly completed"
                    );
                }

                if (state === "failed") {
                    terminalFailureObserved = true;
                    break;
                }

                await sleep(POLL_INTERVAL);
            }

            assert.equal(
                terminalFailureObserved,
                true,
                "Timed out waiting for terminal queue failure"
            );

            // ==============================
            // VERIFY REDIS FAILURE
            // ==============================

            const failedJob =
                await queue.getJob(scanJobId);

            assert.ok(failedJob);

            assert.equal(
                await failedJob.getState(),
                "failed"
            );

            assert.equal(
                failedJob.attemptsMade,
                3
            );

            assert.equal(
                failedJob.failedReason ===
                FAILURE_MESSAGE,
                true
            );

            assert.equal(
                (failedJob.stacktrace ?? []).length,
                0
            );

            const rawFailedReason =
                await redis.hget(
                    queue.toKey(scanJobId),
                    "failedReason"
                );

            const rawStacktrace =
                await redis.hget(
                    queue.toKey(scanJobId),
                    "stacktrace"
                );

            assert.equal(
                rawFailedReason === FAILURE_MESSAGE,
                true
            );

            assert.equal(
                rawStacktrace === null ||
                rawStacktrace === "" ||
                rawStacktrace === "[]",
                true
            );

            console.log(
                "[RUNTIME TEST] Redis failure verified:",
                {
                    attemptsMade:
                        failedJob.attemptsMade,
                    controlledMessage: true,
                    emptyStacktrace: true,
                }
            );

            // ==============================
            // WAIT FOR MYSQL PERSISTENCE
            // ==============================

            const persistenceDeadline =
                Date.now() + 10_000;

            let databaseFailureObserved = false;

            while (
                Date.now() < persistenceDeadline
            ) {
                const record =
                    await prisma.scanJob.findUnique({
                        where: {
                            id: scanJobId,
                        },
                    });

                assert.ok(record);

                if (record.status === "FAILED") {
                    assert.equal(
                        record.errorMessage ===
                        FAILURE_MESSAGE,
                        true
                    );

                    assert.equal(
                        record.targetId,
                        targetId
                    );

                    assert.equal(
                        record.startedAt,
                        null
                    );

                    assert.ok(record.finishedAt);

                    databaseFailureObserved = true;

                    break;
                }

                await sleep(POLL_INTERVAL);
            }

            assert.equal(
                databaseFailureObserved,
                true,
                "Worker did not persist terminal failure"
            );

            console.log(
                "[RUNTIME TEST] MySQL failure verified"
            );

            // ==============================
            // VERIFY NO SCANNER EXECUTION
            // ==============================

            const executions =
                await prisma.scannerExecution.count({
                    where: {
                        scanJobId,
                    },
                });

            const findings =
                await prisma.finding.count({
                    where: {
                        scannerExecution: {
                            scanJobId,
                        },
                    },
                });

            assert.equal(executions, 0);
            assert.equal(findings, 0);

            assert.equal(
                await prisma.scannerExecution.count(),
                baseline.executions
            );

            assert.equal(
                await prisma.finding.count(),
                baseline.findings
            );

            // ==============================
            // VERIFY HISTORICAL QUEUE JOBS
            // ==============================

            const currentFailedIds =
                await redis.zrange(
                    queue.toKey("failed"),
                    "0",
                    "-1"
                );

            assert.deepEqual(
                [...currentFailedIds].sort(),
                [
                    ...historicalFailedIds,
                    scanJobId,
                ].sort()
            );

            const currentCompletedIds =
                await redis.zrange(
                    queue.toKey("completed"),
                    "0",
                    "-1"
                );

            assert.deepEqual(
                [...currentCompletedIds].sort(),
                [...historicalCompletedIds].sort()
            );

            assert.equal(connectionErrors, 0);

            console.log(
                "[RUNTIME TEST] Historical queue jobs preserved"
            );

            // ==============================
            // TARGETED CLEANUP
            // ==============================

            await failedJob.remove();

            assert.equal(
                Boolean(
                    await queue.getJob(scanJobId)
                ),
                false
            );

            await prisma.$transaction([
                prisma.scanJob.delete({
                    where: {
                        id: scanJobId,
                    },
                }),

                prisma.scanTarget.delete({
                    where: {
                        id: targetId,
                    },
                }),

                prisma.project.delete({
                    where: {
                        id: projectId,
                    },
                }),
            ]);

            fixturesCreated = false;

            // ==============================
            // VERIFY BASELINE RESTORATION
            // ==============================

            const finalBaseline = {
                projects:
                    await prisma.project.count(),

                targets:
                    await prisma.scanTarget.count(),

                jobs:
                    await prisma.scanJob.count(),

                executions:
                    await prisma.scannerExecution.count(),

                findings:
                    await prisma.finding.count(),
            };

            assert.deepEqual(
                finalBaseline,
                baseline
            );

            const finalQueueCounts: Record<string, number> = {
                ...await queue.getJobCounts(
                    "waiting",
                    "active",
                    "delayed",
                    "prioritized",
                    "waiting-children",
                    "completed",
                    "failed"
                ),

                paused: await redis.llen(
                    queue.toKey("paused")
                ),
            };

            assert.deepEqual(
                finalQueueCounts,
                baselineQueueCounts
            );

            console.log(
                "[RUNTIME TEST] Database baseline restored:",
                finalBaseline
            );

            console.log(
                "[RUNTIME TEST] Queue baseline restored:",
                finalQueueCounts
            );

            console.log(
                "[RUNTIME TEST] All checks passed"
            );
        } finally {
            // ==============================
            // SAFE FAILURE HANDLING
            // ==============================

            if (
                fixturesCreated ||
                submissionAttempted
            ) {
                if (fixturesCreated) {
                    console.warn(
                        "[RUNTIME TEST] Temporary fixtures require inspection:",
                        {
                            projectId,
                            targetId,
                            scanJobId,
                        }
                    );
                }
            }

            // Do not forcibly remove an active job.
            // Do not delete fixtures while a worker
            // may still be processing the job.

            try {
                await queue.close();
            } finally {
                redis.disconnect();

                await prisma.$disconnect();
            }
        }
    }
);