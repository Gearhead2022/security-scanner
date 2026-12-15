
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
    reconcileScanJobs,
    type RecoveryDependencies,
    type RecoverySummary,
} from "../../src/modules/scan-jobs/scan-job-recovery.core.js";

// ==========================================
// TEST FIXTURES
// ==========================================

const SCAN_JOB_ID =
    "123e4567-e89b-42d3-a456-426614174000";

const TARGET_ID =
    "123e4567-e89b-42d3-a456-426614174001";

const OTHER_ID =
    "123e4567-e89b-42d3-a456-426614174002";

const STARTED_AT =
    new Date("2026-12-14T01:00:00.000Z");

const FINISHED_AT =
    new Date("2026-12-14T01:01:00.000Z");

type Candidate = {
    id: string;
    targetId: string;
    status: "PENDING" | "QUEUED" | "RUNNING";
    startedAt: Date | null;
    finishedAt: Date | null;
};

type QueueFixture = {
    id: string;
    data: {
        scanJobId: string;
        targetId: string;
    };
    returnvalue: unknown;
    processedOn?: number;
    finishedOn?: number;
    failedReason?: string;
    getState: () => Promise<string>;
};

const candidate: Candidate = {
    id: SCAN_JOB_ID,
    targetId: TARGET_ID,
    status: "RUNNING",
    startedAt: STARTED_AT,
    finishedAt: null,
};

const completedResult = {
    success: true,
    scanJobId: SCAN_JOB_ID,
    status: "COMPLETED",
    scannersExecuted: 2,
    succeeded: 2,
    failed: 0,
};

const partialResult = {
    ...completedResult,
    success: false,
    status: "PARTIAL",
    succeeded: 1,
    failed: 1,
};

const failedResult = {
    ...completedResult,
    success: false,
    status: "FAILED",
    succeeded: 0,
    failed: 2,
};

// ==========================================
// MOCK CONFIGURATION
// ==========================================

type MockOptions = {
    candidates?: Candidate[];
    queueJob?: QueueFixture | null;
    executionStatuses?: string[];
    updateCount?: number;
};

type UpdateCall = {
    where: Record<string, unknown>;
    data: Record<string, unknown>;
};

// ==========================================
// QUEUE FIXTURE FACTORY
// ==========================================

function createQueueJob(
    state = "completed",
    overrides: Partial<QueueFixture> = {}
): QueueFixture {
    return {
        id: SCAN_JOB_ID,

        data: {
            scanJobId: SCAN_JOB_ID,
            targetId: TARGET_ID,
        },

        returnvalue: completedResult,

        processedOn: STARTED_AT.getTime(),

        finishedOn: FINISHED_AT.getTime(),

        getState: async () => state,

        ...overrides,
    };
}

// ==========================================
// MOCK DEPENDENCIES
// ==========================================

function createDependencies(
    options: MockOptions = {}
) {
    const candidates =
        options.candidates ?? [candidate];

    const queueJob =
        options.queueJob === undefined
            ? createQueueJob()
            : options.queueJob;

    const executionStatuses =
        options.executionStatuses ??
        ["COMPLETED", "COMPLETED"];

    const updateCount =
        options.updateCount ?? 1;

    const updates: UpdateCall[] = [];

    const candidateQueries: unknown[] = [];

    const executionQueries: unknown[] = [];

    const queueLookups: string[] = [];

    let transactionCount = 0;

    const updateMany = async (
        args: UpdateCall
    ) => {
        updates.push(args);

        return {
            count: updateCount,
        };
    };

    const transactionClient = {
        scannerExecution: {
            findMany: async (args: unknown) => {
                executionQueries.push(args);

                return executionStatuses.map(
                    (status) => ({ status })
                );
            },
        },

        scanJob: {
            updateMany,
        },
    };

    const mockPrisma = {
        scanJob: {
            findMany: async (args: unknown) => {
                candidateQueries.push(args);

                return candidates;
            },

            updateMany,
        },

        scannerExecution:
            transactionClient.scannerExecution,

        $transaction: async <T>(
            callback: (
                tx: typeof transactionClient
            ) => Promise<T>
        ): Promise<T> => {
            transactionCount++;

            return callback(transactionClient);
        },
    };

    const mockQueue = {
        getJob: async (id: string) => {
            queueLookups.push(id);

            return queueJob ?? undefined;
        },
    };

    // Prisma and BullMQ expose generic methods
    // beyond the operations required by these tests.
    // Keep the test-double assertion isolated here.

    const dependencies = {
        prisma: mockPrisma,
        scanQueue: mockQueue,
    } as unknown as RecoveryDependencies;

    return {
        dependencies,
        updates,
        candidateQueries,
        executionQueries,
        queueLookups,

        getTransactionCount: () =>
            transactionCount,
    };
}

// ==========================================
// ASSERTION HELPERS
// ==========================================

function assertAccounting(
    summary: RecoverySummary
): void {
    assert.equal(
        summary.checked,
        summary.recoveredCompleted +
        summary.recoveredPartial +
        summary.recoveredFailed +
        summary.missing +
        summary.inconsistent +
        summary.unchanged
    );
}

async function runRecovery(
    options: MockOptions = {}
) {
    const mocks = createDependencies(options);

    const summary = await reconcileScanJobs(
        mocks.dependencies
    );

    assertAccounting(summary);

    return {
        ...mocks,
        summary,
    };
}

// ==========================================
// RECOVERY CORE TESTS
// ==========================================

describe("Scan recovery core", () => {

    // ======================================
    // CANDIDATE SELECTION
    // ======================================

    it("returns an empty summary when no candidates exist", async () => {
        const result = await runRecovery({
            candidates: [],
        });

        assert.equal(result.summary.checked, 0);
        assert.equal(result.updates.length, 0);
        assert.equal(result.queueLookups.length, 0);
        assert.deepEqual(result.summary.details, []);
    });

    it("selects only nonterminal scan statuses", async () => {
        const result = await runRecovery({
            candidates: [],
        });

        assert.deepEqual(
            result.candidateQueries,
            [{
                where: {
                    status: {
                        in: [
                            "PENDING",
                            "QUEUED",
                            "RUNNING",
                        ],
                    },
                },

                select: {
                    id: true,
                    targetId: true,
                    status: true,
                    startedAt: true,
                    finishedAt: true,
                },

                orderBy: [
                    { requestedAt: "asc" },
                    { id: "asc" },
                ],

                take: 100,
            }]
        );
    });

    // ======================================
    // SUCCESSFUL RECOVERY
    // ======================================

    it("recovers a completed scan", async () => {
        const result = await runRecovery();

        assert.equal(
            result.summary.recoveredCompleted,
            1
        );

        assert.equal(result.updates.length, 1);

        assert.equal(
            result.updates[0]?.data.status,
            "COMPLETED"
        );

        assert.equal(
            result.updates[0]?.data.errorMessage,
            null
        );

        assert.equal(
            result.getTransactionCount(),
            1
        );

        assert.deepEqual(
            result.executionQueries,
            [{
                where: {
                    scanJobId: SCAN_JOB_ID,
                },
                select: {
                    status: true,
                },
            }]
        );
    });

    it("recovers a partial scan", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob(
                "completed",
                {
                    returnvalue: partialResult,
                }
            ),

            executionStatuses: [
                "COMPLETED",
                "FAILED",
            ],
        });

        assert.equal(
            result.summary.recoveredPartial,
            1
        );

        assert.equal(
            result.updates[0]?.data.status,
            "PARTIAL"
        );

        assert.equal(
            result.updates[0]?.data.errorMessage,
            "1 scanner(s) failed"
        );
    });

    it("recovers FAILED when every scanner failed", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob(
                "completed",
                {
                    returnvalue: failedResult,
                }
            ),

            executionStatuses: [
                "FAILED",
                "FAILED",
            ],
        });

        assert.equal(
            result.summary.recoveredFailed,
            1
        );

        assert.equal(
            result.updates[0]?.data.status,
            "FAILED"
        );
    });

    it("recovers a failed queue job", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob("failed"),
        });

        assert.equal(
            result.summary.recoveredFailed,
            1
        );

        assert.equal(
            result.updates[0]?.data.status,
            "FAILED"
        );

        assert.equal(
            result.getTransactionCount(),
            0
        );
    });

    // ======================================
    // QUEUE IDENTITY VALIDATION
    // ======================================

    it("investigates a missing queue record", async () => {
        const result = await runRecovery({
            queueJob: null,
        });

        assert.equal(result.summary.missing, 1);
        assert.equal(result.updates.length, 0);

        assert.equal(
            result.summary.details[0]?.action,
            "investigate"
        );
    });

    it("rejects a mismatched queue job ID", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob(
                "completed",
                { id: OTHER_ID }
            ),
        });

        assert.equal(result.summary.inconsistent, 1);
        assert.equal(result.updates.length, 0);
    });

    it("rejects a mismatched queue payload ID", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob(
                "completed",
                {
                    data: {
                        scanJobId: OTHER_ID,
                        targetId: TARGET_ID,
                    },
                }
            ),
        });

        assert.equal(result.summary.inconsistent, 1);
        assert.equal(result.updates.length, 0);
    });

    it("rejects a mismatched target ID", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob(
                "completed",
                {
                    data: {
                        scanJobId: SCAN_JOB_ID,
                        targetId: OTHER_ID,
                    },
                }
            ),
        });

        assert.equal(result.summary.inconsistent, 1);
        assert.equal(result.updates.length, 0);
    });

    // ======================================
    // WORKER RESULT VALIDATION
    // ======================================

    it("rejects a mismatched worker result ID", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob(
                "completed",
                {
                    returnvalue: {
                        ...completedResult,
                        scanJobId: OTHER_ID,
                    },
                }
            ),
        });

        assert.equal(result.summary.inconsistent, 1);
        assert.equal(result.updates.length, 0);
    });

    it("rejects an invalid worker result", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob(
                "completed",
                { returnvalue: null }
            ),
        });

        assert.equal(result.summary.inconsistent, 1);
        assert.equal(result.updates.length, 0);
    });

    it("rejects a skipped worker result", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob(
                "completed",
                {
                    returnvalue: {
                        success: false,
                        skipped: true,
                        scanJobId: SCAN_JOB_ID,
                    },
                }
            ),
        });

        assert.equal(result.summary.inconsistent, 1);
        assert.equal(result.updates.length, 0);
    });

    // ======================================
    // PERSISTED EXECUTION VALIDATION
    // ======================================

    it("rejects missing persisted executions", async () => {
        const result = await runRecovery({
            executionStatuses: [],
        });

        assert.equal(result.summary.inconsistent, 1);
        assert.equal(result.updates.length, 0);
    });

    it("rejects inconsistent execution counts", async () => {
        const result = await runRecovery({
            executionStatuses: ["COMPLETED"],
        });

        assert.equal(result.summary.inconsistent, 1);
        assert.equal(result.updates.length, 0);
    });

    it("rejects inconsistent execution statuses", async () => {
        const result = await runRecovery({
            executionStatuses: [
                "COMPLETED",
                "FAILED",
            ],
        });

        assert.equal(result.summary.inconsistent, 1);
        assert.equal(result.updates.length, 0);
    });

    it("rejects nonterminal scanner executions", async () => {
        const result = await runRecovery({
            executionStatuses: [
                "COMPLETED",
                "RUNNING",
            ],
        });

        assert.equal(result.summary.inconsistent, 1);
        assert.equal(result.updates.length, 0);
    });

    // ======================================
    // CONDITIONAL UPDATE PROTECTION
    // ======================================

    it("reports unchanged when completed recovery loses a concurrent update", async () => {
        const result = await runRecovery({
            updateCount: 0,
        });

        assert.equal(result.summary.unchanged, 1);

        assert.equal(
            result.summary.recoveredCompleted,
            0
        );

        assert.equal(
            result.summary.details[0]?.action,
            "unchanged"
        );
    });

    it("reports unchanged when failed recovery loses a concurrent update", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob("failed"),
            updateCount: 0,
        });

        assert.equal(result.summary.unchanged, 1);

        assert.equal(
            result.summary.recoveredFailed,
            0
        );
    });

    for (const state of ["completed", "failed"]) {
        it(`includes the full conditional update guard for ${state}`, async () => {
            const result = await runRecovery({
                queueJob: createQueueJob(state),
            });

            assert.deepEqual(
                result.updates[0]?.where,
                {
                    id: SCAN_JOB_ID,
                    targetId: TARGET_ID,
                    status: "RUNNING",
                    startedAt: STARTED_AT,
                    finishedAt: null,
                }
            );
        });
    }

    // ======================================
    // NONTERMINAL QUEUE STATES
    // ======================================

    it("preserves an active queue job", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob("active"),
        });

        assert.equal(result.summary.unchanged, 1);
        assert.equal(result.updates.length, 0);
    });

    for (const state of [
        "waiting",
        "delayed",
        "prioritized",
    ]) {
        it(`investigates a RUNNING scan in ${state} state`, async () => {
            const result = await runRecovery({
                queueJob: createQueueJob(state),
            });

            assert.equal(
                result.summary.inconsistent,
                1
            );

            assert.equal(result.updates.length, 0);
        });
    }

    it("preserves a pending scan awaiting processing", async () => {
        const result = await runRecovery({
            candidates: [{
                ...candidate,
                status: "PENDING",
            }],

            queueJob: createQueueJob("waiting"),
        });

        assert.equal(result.summary.unchanged, 1);
        assert.equal(result.updates.length, 0);
    });

    it("investigates an unknown queue state", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob("unknown"),
        });

        assert.equal(result.summary.inconsistent, 1);
        assert.equal(result.updates.length, 0);
    });

    // ======================================
    // TIMESTAMP ACCURACY
    // ======================================

    it("preserves existing database timestamps", async () => {
        const result = await runRecovery({
            candidates: [{
                ...candidate,
                finishedAt: FINISHED_AT,
            }],

            queueJob: createQueueJob(
                "completed",
                {
                    processedOn: 1000,
                    finishedOn: 2000,
                }
            ),
        });

        assert.deepEqual(
            result.updates[0]?.data.startedAt,
            STARTED_AT
        );

        assert.deepEqual(
            result.updates[0]?.data.finishedAt,
            FINISHED_AT
        );
    });

    it("uses valid queue timestamps when database timestamps are missing", async () => {
        const result = await runRecovery({
            candidates: [{
                ...candidate,
                startedAt: null,
                finishedAt: null,
            }],
        });

        assert.deepEqual(
            result.updates[0]?.data.startedAt,
            STARTED_AT
        );

        assert.deepEqual(
            result.updates[0]?.data.finishedAt,
            FINISHED_AT
        );
    });

    it("preserves null when timestamps are unavailable", async () => {
        const result = await runRecovery({
            candidates: [{
                ...candidate,
                startedAt: null,
            }],

            queueJob: createQueueJob(
                "completed",
                {
                    processedOn: undefined,
                    finishedOn: undefined,
                }
            ),
        });

        assert.equal(
            result.updates[0]?.data.startedAt,
            null
        );

        assert.equal(
            result.updates[0]?.data.finishedAt,
            null
        );
    });

    it("rejects invalid queue timestamps", async () => {
        const result = await runRecovery({
            candidates: [{
                ...candidate,
                startedAt: null,
            }],

            queueJob: createQueueJob(
                "completed",
                {
                    processedOn: Number.NaN,
                    finishedOn: -1000,
                }
            ),
        });

        assert.equal(
            result.updates[0]?.data.startedAt,
            null
        );

        assert.equal(
            result.updates[0]?.data.finishedAt,
            null
        );
    });

    it("preserves null finish time for failed jobs without a queue timestamp", async () => {
        const result = await runRecovery({
            queueJob: createQueueJob(
                "failed",
                {
                    finishedOn: undefined,
                }
            ),
        });

        assert.equal(
            result.updates[0]?.data.finishedAt,
            null
        );
    });

    // ======================================
    // SENSITIVE INFORMATION PROTECTION
    // ======================================

    it("does not persist raw queue failure details", async () => {
        const sensitiveMessage =
            "Synthetic sensitive failure information";

        const result = await runRecovery({
            queueJob: createQueueJob(
                "failed",
                {
                    failedReason: sensitiveMessage,
                }
            ),
        });

        assert.equal(
            result.updates[0]?.data.errorMessage,
            "Scan job failed during queue processing"
        );

        assert.equal(
            JSON.stringify(result.summary)
                .includes(sensitiveMessage),
            false
        );
    });

    // ======================================
    // SUMMARY ACCOUNTING
    // ======================================

    it("maintains consistent accounting across multiple candidates", async () => {
        const result = await runRecovery({
            candidates: [
                candidate,
                {
                    ...candidate,
                    id: OTHER_ID,
                },
            ],
        });

        assert.equal(result.summary.checked, 2);

        assert.equal(
            result.summary.recoveredCompleted,
            1
        );

        assert.equal(
            result.summary.inconsistent,
            1
        );

        assert.equal(result.updates.length, 1);

        assert.deepEqual(
            result.queueLookups,
            [SCAN_JOB_ID, OTHER_ID]
        );
    });
});
