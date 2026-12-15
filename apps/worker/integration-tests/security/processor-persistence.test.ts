import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";

import {
    Queue,
    Worker,
    RateLimitError,
    UnrecoverableError,
} from "bullmq";

import { Redis } from "ioredis";

import {
    createSafeProcessorError,
} from "../../src/utils/safe-processor-error.js";

// ==========================================
// TEST CONSTANTS
// ==========================================

const TEST_QUEUE_NAME =
    `security-scans-security-test-${randomUUID()}`;

const TEST_SECRET =
    "SYNTHETIC_SECURITY_TEST_SECRET";

const FAILURE_MESSAGE =
    "Scan job failed during queue processing";

const REDIS_HOST = "127.0.0.1";
const REDIS_PORT = 6380;

type FailureScenario =
    | "ordinary"
    | "retryable"
    | "unrecoverable"
    | "custom-rate-limit"
    | "valid-rate-limit";

interface TestJobData {
    scenario: FailureScenario;
}

// ==========================================
// SYNTHETIC EXCEPTION FACTORY
// ==========================================

function createSyntheticError(
    scenario: FailureScenario
): Error {
    let error: Error;

    switch (scenario) {
        case "unrecoverable":
            error = new UnrecoverableError(TEST_SECRET);
            break;

        case "custom-rate-limit":
            error = new RateLimitError(TEST_SECRET);
            break;

        case "valid-rate-limit":
            error = new RateLimitError();
            break;

        default:
            error = new Error(TEST_SECRET);
            break;
    }

    error.stack =
        `Synthetic sensitive stack: ${TEST_SECRET}`;

    Object.assign(error, {
        password: TEST_SECRET,
        cause: new Error(TEST_SECRET),
        code: TEST_SECRET,
    });

    return error;
}

// ==========================================
// BOUNDED JOB STATE VERIFICATION
// ==========================================

async function waitForJobState(
    queue: Queue<TestJobData>,
    jobId: string,
    expectedState: "failed" | "completed",
    timeoutMs = 30000
): Promise<void> {
    const deadline = Date.now() + timeoutMs;

    while (Date.now() < deadline) {
        const job = await queue.getJob(jobId);

        if (job) {
            const state = await job.getState();

            if (state === expectedState) {
                return;
            }
        }

        await sleep(100);
    }

    throw new Error(
        `Test job did not reach ${expectedState} state`
    );
}

// ==========================================
// REDIS PERSISTENCE ASSERTIONS
// ==========================================

async function assertSafeFailure(
    queue: Queue<TestJobData>,
    redis: Redis,
    jobId: string,
    expectedAttempts: number
): Promise<void> {
    const job = await queue.getJob(jobId);

    assert.ok(job);

    assert.equal(
        await job.getState(),
        "failed"
    );

    assert.equal(
        job.attemptsMade,
        expectedAttempts
    );

    assert.equal(
        job.failedReason === FAILURE_MESSAGE,
        true,
        "Unexpected persisted failure message"
    );

    assert.deepEqual(
        job.stacktrace ?? [],
        []
    );

    const jobKey = queue.toKey(jobId);

    const failedReason = await redis.hget(
        jobKey,
        "failedReason"
    );

    const stacktrace = await redis.hget(
        jobKey,
        "stacktrace"
    );

    assert.equal(
        failedReason === FAILURE_MESSAGE,
        true,
        "Redis failure message was not controlled"
    );

    assert.ok(
        stacktrace === null ||
        stacktrace === "" ||
        stacktrace === "[]",
        "Redis retained an unexpected stack trace"
    );

    const fields = await redis.hgetall(jobKey);

    assert.equal(
        Object.values(fields).some(
            (value) => value.includes(TEST_SECRET)
        ),
        false,
        "Synthetic marker was retained in Redis"
    );
}

// ==========================================
// INTEGRATION TEST
// ==========================================

test(
    "BullMQ processor failure persistence security",
    { timeout: 120000 },
    async (t) => {
        const connectionOptions = {
            host: REDIS_HOST,
            port: REDIS_PORT,
            connectTimeout: 5000,
            enableReadyCheck: true,
            maxRetriesPerRequest: null,
        };

        const redis = new Redis({
            ...connectionOptions,
            maxRetriesPerRequest: 1,
            retryStrategy: () => null,
        });

        const queue = new Queue<TestJobData>(
            TEST_QUEUE_NAME,
            {
                connection: {
                    ...connectionOptions,
                    maxRetriesPerRequest: 1,
                },

                defaultJobOptions: {
                    attempts: 3,

                    backoff: {
                        type: "exponential",
                        delay: 5000,
                    },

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

        let worker:
            | Worker<TestJobData>
            | undefined;

        let workerErrorCount = 0;

        const executionCounts =
            new Map<string, number>();

        redis.on("error", () => {
            workerErrorCount++;
        });

        queue.on("error", () => {
            workerErrorCount++;
        });

        try {
            assert.equal(
                await redis.ping(),
                "PONG"
            );

            await queue.waitUntilReady();

            worker = new Worker<TestJobData>(
                TEST_QUEUE_NAME,

                async (job) => {
                    const jobId = job.id!;

                    const executions =
                        (executionCounts.get(jobId) ?? 0) + 1;

                    executionCounts.set(
                        jobId,
                        executions
                    );

                    try {
                        if (
                            job.data.scenario ===
                            "valid-rate-limit"
                        ) {
                            if (executions === 1) {
                                await worker!.rateLimit(1000);

                                throw createSyntheticError(
                                    "valid-rate-limit"
                                );
                            }

                            return { success: true };
                        }

                        throw createSyntheticError(
                            job.data.scenario
                        );
                    } catch (error: unknown) {
                        throw createSafeProcessorError(error);
                    }
                },

                {
                    connection: connectionOptions,
                    concurrency: 1,
                    autorun: false,

                    limiter: {
                        max: 100,
                        duration: 1000,
                    },
                }
            );

            worker.on("error", () => {
                workerErrorCount++;
            });

            await worker.waitUntilReady();

            void worker.run().catch(() => {
                workerErrorCount++;
            });

            // ==================================
            // RT-01 / RT-02 / RT-03
            // ==================================

            await t.test(
                "sanitizes ordinary failure persistence",
                async () => {
                    const job = await queue.add(
                        "ordinary-failure",
                        { scenario: "ordinary" },
                        {
                            attempts: 1,
                        }
                    );

                    assert.ok(job.id);

                    await waitForJobState(
                        queue,
                        job.id,
                        "failed"
                    );

                    await assertSafeFailure(
                        queue,
                        redis,
                        job.id,
                        1
                    );
                }
            );

            // ==================================
            // RT-04 — RETRYABLE FAILURE
            // ==================================

            await t.test(
                "preserves configured retry attempts",
                async () => {
                    const job = await queue.add(
                        "retryable-failure",
                        { scenario: "retryable" }
                    );

                    assert.ok(job.id);

                    await waitForJobState(
                        queue,
                        job.id,
                        "failed"
                    );

                    await assertSafeFailure(
                        queue,
                        redis,
                        job.id,
                        3
                    );

                    assert.equal(
                        executionCounts.get(job.id),
                        3
                    );
                }
            );

            // ==================================
            // RT-05 — UNRECOVERABLE FAILURE
            // ==================================

            await t.test(
                "preserves unrecoverable failure semantics",
                async () => {
                    const job = await queue.add(
                        "unrecoverable-failure",
                        { scenario: "unrecoverable" }
                    );

                    assert.ok(job.id);

                    await waitForJobState(
                        queue,
                        job.id,
                        "failed"
                    );

                    await assertSafeFailure(
                        queue,
                        redis,
                        job.id,
                        1
                    );

                    assert.equal(
                        executionCounts.get(job.id),
                        1
                    );
                }
            );

            // ==================================
            // RT-06 — CUSTOM RATE LIMIT ERROR
            // ==================================

            await t.test(
                "treats custom rate-limit errors as failures",
                async () => {
                    const job = await queue.add(
                        "custom-rate-limit-failure",
                        { scenario: "custom-rate-limit" },
                        {
                            attempts: 1,
                        }
                    );

                    assert.ok(job.id);

                    await waitForJobState(
                        queue,
                        job.id,
                        "failed"
                    );

                    await assertSafeFailure(
                        queue,
                        redis,
                        job.id,
                        1
                    );
                }
            );

            // ==================================
            // RT-07 — VALID RATE LIMIT ERROR
            // ==================================

            await t.test(
                "preserves valid rate-limit control flow",
                async () => {
                    const job = await queue.add(
                        "valid-rate-limit",
                        { scenario: "valid-rate-limit" }
                    );

                    assert.ok(job.id);

                    await waitForJobState(
                        queue,
                        job.id,
                        "completed"
                    );

                    const persistedJob =
                        await queue.getJob(job.id);

                    assert.ok(persistedJob);

                    assert.equal(
                        executionCounts.get(job.id),
                        2
                    );

                    assert.equal(
                        persistedJob.attemptsMade,
                        1
                    );

                    assert.equal(
                        Boolean(persistedJob.failedReason),
                        false
                    );

                    assert.deepEqual(
                        persistedJob.stacktrace ?? [],
                        []
                    );
                }
            );

            // ==================================
            // FINAL QUEUE VERIFICATION
            // ==================================

            await t.test(
                "preserves expected isolated queue state",
                async () => {
                    const counts =
                        await queue.getJobCounts(
                            "waiting",
                            "active",
                            "delayed",
                            "completed",
                            "failed"
                        );

                    assert.equal(counts.waiting, 0);
                    assert.equal(counts.active, 0);
                    assert.equal(counts.delayed, 0);
                    assert.equal(counts.completed, 1);
                    assert.equal(counts.failed, 4);

                    assert.equal(
                        workerErrorCount,
                        0
                    );
                }
            );
        } finally {
            // ==================================
            // RT-08 — ISOLATED RESOURCE CLEANUP
            // ==================================

            const queueKeyPattern =
                `${queue.toKey("")}*`;

            try {
                // Close the worker before removing
                // the temporary queue.

                try {
                    if (worker) {
                        await worker.close();
                    }

                    // Explicitly remove the temporary rate limiter.
                    await queue.removeRateLimitKey();

                    await queue.obliterate({
                        force: true,
                    });
                } finally {
                    await queue.close();
                }

                // Verify the entire temporary
                // queue namespace.

                let cursor = "0";

                const remainingKeys =
                    new Set<string>();

                do {
                    const [nextCursor, keys] =
                        await redis.scan(
                            cursor,
                            "MATCH",
                            queueKeyPattern,
                            "COUNT",
                            100
                        );

                    cursor = nextCursor;

                    for (const key of keys) {
                        remainingKeys.add(key);
                    }
                } while (cursor !== "0");

                // Report key names only.
                // Never retrieve stored values.

                assert.equal(
                    remainingKeys.size,
                    0,
                    `Temporary queue keys remain: ${[...remainingKeys].join(", ")
                    }`
                );

                console.log(
                    "[SECURITY TEST] Temporary queue cleanup verified"
                );
            } finally {
                redis.disconnect();
            }
        }
    }
);