import assert from "node:assert/strict";

import {
    describe,
    it,
} from "node:test";

import {
    DelayedError,
    RateLimitError,
    UnrecoverableError,
    WaitingChildrenError,
    WaitingError,
} from "bullmq";

import {
    createSafeProcessorError,
} from "../../src/utils/safe-processor-error.js";

// ==========================================
// TEST CONSTANTS
// ==========================================

const FAILURE_MESSAGE =
    "Scan job failed during queue processing";

const RATE_LIMIT_MESSAGE =
    "bullmq:rateLimitExceeded";

const TEST_SECRET =
    "TEST_SECRET_VALUE";

// ==========================================
// ASSERTION HELPERS
// ==========================================

function assertNoSensitiveInformation(
    error: Error
): void {
    assert.equal(
        error.message.includes(TEST_SECRET),
        false
    );

    assert.equal(
        error.stack,
        undefined
    );

    assert.equal(
        Object.hasOwn(error, "cause"),
        false
    );

    assert.equal(
        Object.hasOwn(error, "password"),
        false
    );

    assert.equal(
        Object.hasOwn(error, "code"),
        false
    );
}

function assertGenericFailure(
    error: Error
): void {
    assert.equal(
        Object.getPrototypeOf(error),
        Error.prototype
    );

    assert.equal(
        error.name,
        "Error"
    );

    assert.equal(
        error.message,
        FAILURE_MESSAGE
    );

    assertNoSensitiveInformation(error);
}

// ==========================================
// SAFE PROCESSOR ERROR TESTS
// ==========================================

describe("Safe processor errors", () => {

    // ======================================
    // ORDINARY EXCEPTION HANDLING
    // ======================================

    describe("Ordinary exception handling", () => {

        it("replaces standard errors", () => {
            const original = new Error(TEST_SECRET);

            const result =
                createSafeProcessorError(original);

            assert.notEqual(result, original);

            assertGenericFailure(result);
        });

        it("replaces TypeError instances", () => {
            const result = createSafeProcessorError(
                new TypeError(TEST_SECRET)
            );

            assertGenericFailure(result);
        });

        it("replaces RangeError instances", () => {
            const result = createSafeProcessorError(
                new RangeError(TEST_SECRET)
            );

            assertGenericFailure(result);
        });

        it("replaces SyntaxError instances", () => {
            const result = createSafeProcessorError(
                new SyntaxError(TEST_SECRET)
            );

            assertGenericFailure(result);
        });
    });

    // ======================================
    // SENSITIVE INFORMATION PROTECTION
    // ======================================

    describe("Sensitive information protection", () => {

        it("excludes the original error message", () => {
            const original = new Error(
                `Database failure: ${TEST_SECRET}`
            );

            const result =
                createSafeProcessorError(original);

            assertGenericFailure(result);
        });

        it("excludes the original stack trace", () => {
            const original = new Error("Failure");

            original.stack =
                `Sensitive stack: ${TEST_SECRET}`;

            const result =
                createSafeProcessorError(original);

            assertGenericFailure(result);

            assert.notEqual(
                result.stack,
                original.stack
            );
        });

        it("removes newly generated stack traces", () => {
            const result = createSafeProcessorError(
                new Error("Failure")
            );

            assert.equal(
                result.stack,
                undefined
            );
        });

        it("excludes nested error causes", () => {
            const original = new Error("Failure", {
                cause: new Error(TEST_SECRET),
            });

            const result =
                createSafeProcessorError(original);

            assertGenericFailure(result);
        });

        it("excludes custom error properties", () => {
            const original = Object.assign(
                new Error("Failure"),
                {
                    password: TEST_SECRET,
                    code: TEST_SECRET,
                }
            );

            const result =
                createSafeProcessorError(original);

            assertGenericFailure(result);
        });

        it("excludes custom error names", () => {
            const original = new Error("Failure");

            original.name = TEST_SECRET;

            const result =
                createSafeProcessorError(original);

            assertGenericFailure(result);
        });

        it("does not mutate the original error", () => {
            const original = new Error(TEST_SECRET);

            original.stack =
                `Original stack: ${TEST_SECRET}`;

            const originalStack = original.stack;

            const result =
                createSafeProcessorError(original);

            assert.notEqual(result, original);

            assert.equal(
                original.message,
                TEST_SECRET
            );

            assert.equal(
                original.stack,
                originalStack
            );

            assertGenericFailure(result);
        });
    });

    // ======================================
    // BULLMQ SPECIAL EXCEPTIONS
    // ======================================

    describe("BullMQ special exceptions", () => {

        it("preserves DelayedError semantics", () => {
            const original =
                new DelayedError(TEST_SECRET);

            const result =
                createSafeProcessorError(original);

            assert.notEqual(result, original);

            assert.ok(
                result instanceof DelayedError
            );

            assert.equal(
                result.message,
                "bullmq:movedToDelayed"
            );

            assertNoSensitiveInformation(result);
        });

        it("preserves WaitingError semantics", () => {
            const original =
                new WaitingError(TEST_SECRET);

            const result =
                createSafeProcessorError(original);

            assert.notEqual(result, original);

            assert.ok(
                result instanceof WaitingError
            );

            assert.equal(
                result.message,
                "bullmq:movedToWait"
            );

            assertNoSensitiveInformation(result);
        });

        it("preserves WaitingChildrenError semantics", () => {
            const original =
                new WaitingChildrenError(TEST_SECRET);

            const result =
                createSafeProcessorError(original);

            assert.notEqual(result, original);

            assert.ok(
                result instanceof WaitingChildrenError
            );

            assert.equal(
                result.message,
                "bullmq:movedToWaitingChildren"
            );

            assertNoSensitiveInformation(result);
        });

        it("preserves valid RateLimitError semantics", () => {
            const original =
                new RateLimitError();

            const result =
                createSafeProcessorError(original);

            assert.notEqual(result, original);

            assert.ok(
                result instanceof RateLimitError
            );

            assert.equal(
                result.message,
                RATE_LIMIT_MESSAGE
            );

            assertNoSensitiveInformation(result);
        });

        it("preserves an explicit valid rate-limit message", () => {
            const original =
                new RateLimitError(
                    RATE_LIMIT_MESSAGE
                );

            const result =
                createSafeProcessorError(original);

            assert.ok(
                result instanceof RateLimitError
            );

            assert.equal(
                result.message,
                RATE_LIMIT_MESSAGE
            );

            assertNoSensitiveInformation(result);
        });

        it("replaces custom-message RateLimitError instances", () => {
            const original =
                new RateLimitError(TEST_SECRET);

            const result =
                createSafeProcessorError(original);

            assertGenericFailure(result);

            assert.equal(
                result instanceof RateLimitError,
                false
            );
        });

        it("rejects modified rate-limit messages", () => {
            const values = [
                "",
                `${RATE_LIMIT_MESSAGE} `,
                ` ${RATE_LIMIT_MESSAGE}`,
                RATE_LIMIT_MESSAGE.toUpperCase(),
                `${RATE_LIMIT_MESSAGE}:${TEST_SECRET}`,
            ];

            for (const message of values) {
                const result =
                    createSafeProcessorError(
                        new RateLimitError(message)
                    );

                assertGenericFailure(result);
            }
        });

        it("does not trust arbitrary rate-limit messages", () => {
            const original =
                new Error(RATE_LIMIT_MESSAGE);

            const result =
                createSafeProcessorError(original);

            assertGenericFailure(result);

            assert.equal(
                result instanceof RateLimitError,
                false
            );
        });

        it("does not trust arbitrary rate-limit names", () => {
            const original =
                new Error(RATE_LIMIT_MESSAGE);

            original.name = "RateLimitError";

            const result =
                createSafeProcessorError(original);

            assertGenericFailure(result);
        });

        it("preserves UnrecoverableError semantics", () => {
            const original =
                new UnrecoverableError(TEST_SECRET);

            const result =
                createSafeProcessorError(original);

            assert.notEqual(result, original);

            assert.ok(
                result instanceof UnrecoverableError
            );

            assert.equal(
                result.message,
                FAILURE_MESSAGE
            );

            assertNoSensitiveInformation(result);
        });
    });

    // ======================================
    // DEFENSIVE ERROR HANDLING
    // ======================================

    describe("Defensive error handling", () => {

        it("handles primitive thrown values", () => {
            const values: unknown[] = [
                TEST_SECRET,
                123,
                true,
                Symbol(TEST_SECRET),
                123n,
            ];

            for (const value of values) {
                assertGenericFailure(
                    createSafeProcessorError(value)
                );
            }
        });

        it("handles null and undefined", () => {
            assertGenericFailure(
                createSafeProcessorError(null)
            );

            assertGenericFailure(
                createSafeProcessorError(undefined)
            );
        });

        it("does not trust arbitrary error names", () => {
            const original = new Error(TEST_SECRET);

            original.name = "UnrecoverableError";

            const result =
                createSafeProcessorError(original);

            assertGenericFailure(result);

            assert.equal(
                result instanceof UnrecoverableError,
                false
            );
        });

        it("handles throwing prototype proxy traps", () => {
            const original = new Proxy({}, {
                getPrototypeOf() {
                    throw new Error(TEST_SECRET);
                },
            });

            const result =
                createSafeProcessorError(original);

            assertGenericFailure(result);
        });

        it("does not invoke rate-limit message getters", () => {
            const original = new RateLimitError();

            let getterCalls = 0;

            Object.defineProperty(
                original,
                "message",
                {
                    configurable: true,

                    get() {
                        getterCalls++;

                        return RATE_LIMIT_MESSAGE;
                    },
                }
            );

            const result =
                createSafeProcessorError(original);

            assert.equal(
                getterCalls,
                0
            );

            assertGenericFailure(result);
        });

        it("handles throwing message getters", () => {
            const original = new RateLimitError();

            let getterCalls = 0;

            Object.defineProperty(
                original,
                "message",
                {
                    configurable: true,

                    get() {
                        getterCalls++;

                        throw new Error(TEST_SECRET);
                    },
                }
            );

            const result =
                createSafeProcessorError(original);

            assert.equal(
                getterCalls,
                0
            );

            assertGenericFailure(result);
        });

        it("handles throwing property descriptor traps", () => {
            const original = new Proxy(
                new RateLimitError(),
                {
                    getOwnPropertyDescriptor() {
                        throw new Error(TEST_SECRET);
                    },
                }
            );

            const result =
                createSafeProcessorError(original);

            assertGenericFailure(result);
        });
    });
});