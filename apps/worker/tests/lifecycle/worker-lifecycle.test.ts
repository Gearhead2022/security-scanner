import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
    createCleanupCoordinator,
} from "../../src/lifecycle/worker-lifecycle.js";

import {
    createPendingOperationTracker,
} from "../../src/lifecycle/pending-operations.js";

import {
    OperationTimeoutError,
    withOperationTimeout,
} from "../../src/lifecycle/operation-timeout.js";

import {
    closeRedisConnection,
} from "../../src/lifecycle/redis-cleanup.js";

// ==========================================
// CLEANUP COORDINATOR
// ==========================================

describe("Cleanup coordinator", () => {
    it("executes cleanup steps in order", async () => {
        const executed: string[] = [];

        const lifecycle = createCleanupCoordinator([
            {
                name: "worker",
                execute: async () => {
                    executed.push("worker");
                },
            },
            {
                name: "persistence",
                execute: async () => {
                    executed.push("persistence");
                },
            },
            {
                name: "redis",
                execute: async () => {
                    executed.push("redis");
                },
            },
            {
                name: "database",
                execute: async () => {
                    executed.push("database");
                },
            },
        ]);

        const result = await lifecycle.cleanup();

        assert.deepEqual(executed, [
            "worker",
            "persistence",
            "redis",
            "database",
        ]);

        assert.equal(result.success, true);
        assert.equal(result.completed, 4);
        assert.equal(result.failed, 0);
    });

    it("executes cleanup only once", async () => {
        let executions = 0;

        const lifecycle = createCleanupCoordinator([
            {
                name: "worker",
                execute: async () => {
                    executions++;
                },
            },
        ]);

        assert.equal(lifecycle.isShuttingDown(), false);

        const first = lifecycle.cleanup();
        const second = lifecycle.cleanup();

        assert.equal(first, second);
        assert.equal(lifecycle.isShuttingDown(), true);

        await Promise.all([first, second]);

        assert.equal(executions, 1);
    });

    it("records failures and continues cleanup", async () => {
        let databaseClosed = false;

        const lifecycle = createCleanupCoordinator([
            {
                name: "redis",
                execute: async () => {
                    throw new Error("Synthetic cleanup failure");
                },
            },
            {
                name: "database",
                execute: async () => {
                    databaseClosed = true;
                },
            },
        ]);

        const result = await lifecycle.cleanup();

        assert.equal(result.success, false);
        assert.equal(result.completed, 1);
        assert.equal(result.failed, 1);
        assert.equal(databaseClosed, true);

        assert.deepEqual(result.results, [
            {
                name: "redis",
                success: false,
            },
            {
                name: "database",
                success: true,
            },
        ]);
    });
});

// ==========================================
// PENDING OPERATIONS
// ==========================================

describe("Pending operation tracker", () => {
    it("waits for pending operations to settle", async () => {
        const tracker = createPendingOperationTracker();

        let complete!: () => void;

        const operation = new Promise<void>((resolve) => {
            complete = resolve;
        });

        tracker.track(operation);

        assert.equal(tracker.size(), 1);

        let drained = false;

        const draining = tracker.drain().then(() => {
            drained = true;
        });

        await Promise.resolve();

        assert.equal(drained, false);

        complete();

        await draining;

        assert.equal(drained, true);
        assert.equal(tracker.size(), 0);
    });

    it("removes rejected operations", async () => {
        const tracker = createPendingOperationTracker();

        const operation = tracker.track(
            Promise.reject(
                new Error("Synthetic persistence failure")
            )
        );

        await assert.rejects(operation);

        await tracker.drain();

        assert.equal(tracker.size(), 0);
    });
});

// ==========================================
// OPERATION TIMEOUT
// ==========================================

describe("Operation timeout", () => {
    it("returns successful operation results", async () => {
        const result = await withOperationTimeout(
            async () => "completed",
            1_000
        );

        assert.equal(result, "completed");
    });

    it("rejects operations that exceed the timeout", async () => {
        await assert.rejects(
            withOperationTimeout(
                () => new Promise<void>(() => { }),
                20
            ),
            OperationTimeoutError
        );
    });
});

// ==========================================
// REDIS CLEANUP
// ==========================================

describe("Redis cleanup", () => {
    it("gracefully closes a ready connection", async () => {
        let quitCalls = 0;
        let disconnectCalls = 0;

        await closeRedisConnection({
            status: "ready",

            quit: async () => {
                quitCalls++;
                return "OK";
            },

            disconnect: () => {
                disconnectCalls++;
            },
        });

        assert.equal(quitCalls, 1);
        assert.equal(disconnectCalls, 0);
    });

    it("disconnects when graceful quit fails", async () => {
        let disconnectCalls = 0;

        await closeRedisConnection({
            status: "ready",

            quit: async () => {
                throw new Error("Synthetic Redis failure");
            },

            disconnect: () => {
                disconnectCalls++;
            },
        });

        assert.equal(disconnectCalls, 1);
    });

    it("disconnects unavailable connections directly", async () => {
        let quitCalls = 0;
        let disconnectCalls = 0;

        await closeRedisConnection({
            status: "reconnecting",

            quit: async () => {
                quitCalls++;
                return "OK";
            },

            disconnect: () => {
                disconnectCalls++;
            },
        });

        assert.equal(quitCalls, 0);
        assert.equal(disconnectCalls, 1);
    });

    it("ignores already closed connections", async () => {
        let quitCalls = 0;
        let disconnectCalls = 0;

        await closeRedisConnection({
            status: "end",

            quit: async () => {
                quitCalls++;
                return "OK";
            },

            disconnect: () => {
                disconnectCalls++;
            },
        });

        assert.equal(quitCalls, 0);
        assert.equal(disconnectCalls, 0);
    });
});