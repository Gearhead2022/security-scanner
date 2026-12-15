
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
    getSafeErrorDiagnostic,
} from "@repo/shared";

// ==========================================
// TEST FIXTURES
// ==========================================

const SECRET = "TEST_SECRET_VALUE";

const UNKNOWN_DIAGNOSTIC = {
    category: "UnknownError",
    code: "UNKNOWN_ERROR",
} as const;

const ALLOWED_CODES = [
    // Network
    "ECONNREFUSED",
    "ECONNRESET",
    "ETIMEDOUT",
    "EHOSTUNREACH",
    "ENETUNREACH",
    "ENOTFOUND",
    "EAI_AGAIN",
    "EPIPE",

    // Server
    "EADDRINUSE",
    "EADDRNOTAVAIL",

    // Filesystem and process
    "ENOENT",
    "EACCES",
    "EPERM",
    "ENOSPC",
    "EMFILE",
    "ENFILE",

    // Prisma
    "P1000",
    "P1001",
    "P1002",
    "P1008",
    "P1017",
    "P2002",
    "P2003",
    "P2024",
    "P2025",
    "P2028",
    "P2034",
] as const;

// ==========================================
// SAFE ERROR DIAGNOSTIC TESTS
// ==========================================

describe("Safe error diagnostics", () => {
    // ======================================
    // ERROR CLASSIFICATION
    // ======================================

    describe("Error classification", () => {
        it("classifies standard errors", () => {
            assert.deepEqual(
                getSafeErrorDiagnostic(
                    new Error(SECRET)
                ),
                {
                    category: "Error",
                    code: "UNKNOWN_ERROR",
                }
            );
        });

        it("classifies TypeError", () => {
            assert.deepEqual(
                getSafeErrorDiagnostic(
                    new TypeError(SECRET)
                ),
                {
                    category: "TypeError",
                    code: "UNKNOWN_ERROR",
                }
            );
        });

        it("classifies RangeError", () => {
            assert.deepEqual(
                getSafeErrorDiagnostic(
                    new RangeError(SECRET)
                ),
                {
                    category: "RangeError",
                    code: "UNKNOWN_ERROR",
                }
            );
        });

        it("classifies SyntaxError", () => {
            assert.deepEqual(
                getSafeErrorDiagnostic(
                    new SyntaxError(SECRET)
                ),
                {
                    category: "SyntaxError",
                    code: "UNKNOWN_ERROR",
                }
            );
        });

        it("classifies ReferenceError", () => {
            assert.deepEqual(
                getSafeErrorDiagnostic(
                    new ReferenceError(SECRET)
                ),
                {
                    category: "ReferenceError",
                    code: "UNKNOWN_ERROR",
                }
            );
        });
    });

    // ======================================
    // ERROR CODE ALLOWLIST
    // ======================================

    describe("Error code allowlist", () => {
        it("preserves every allowlisted error code", () => {
            for (const code of ALLOWED_CODES) {
                const error = Object.assign(
                    new Error(SECRET),
                    { code }
                );

                assert.deepEqual(
                    getSafeErrorDiagnostic(error),
                    {
                        category: "Error",
                        code,
                    },
                    `Unexpected diagnostic for ${code}`
                );
            }
        });

        it("rejects unknown error codes", () => {
            const error = Object.assign(
                new Error(SECRET),
                { code: SECRET }
            );

            assert.deepEqual(
                getSafeErrorDiagnostic(error),
                {
                    category: "Error",
                    code: "UNKNOWN_ERROR",
                }
            );
        });

        it("rejects non-string error codes", () => {
            const invalidCodes = [
                123,
                true,
                null,
                undefined,
                { value: SECRET },
                ["ECONNREFUSED"],
            ];

            for (const code of invalidCodes) {
                const error = Object.assign(
                    new Error(SECRET),
                    { code }
                );

                assert.deepEqual(
                    getSafeErrorDiagnostic(error),
                    {
                        category: "Error",
                        code: "UNKNOWN_ERROR",
                    }
                );
            }
        });

        it("rejects inherited error codes", () => {
            class InheritedCodeError extends Error { }

            Object.defineProperty(
                InheritedCodeError.prototype,
                "code",
                {
                    value: "ECONNREFUSED",
                    configurable: true,
                }
            );

            assert.deepEqual(
                getSafeErrorDiagnostic(
                    new InheritedCodeError(SECRET)
                ),
                {
                    category: "Error",
                    code: "UNKNOWN_ERROR",
                }
            );
        });
    });

    // ======================================
    // UNKNOWN ERROR INPUTS
    // ======================================

    describe("Unknown error inputs", () => {
        it("handles primitive error values", () => {
            const inputs = [
                SECRET,
                123,
                true,
                false,
                Symbol(SECRET),
                123n,
            ];

            for (const input of inputs) {
                assert.deepEqual(
                    getSafeErrorDiagnostic(input),
                    UNKNOWN_DIAGNOSTIC
                );
            }
        });

        it("handles null and undefined", () => {
            assert.deepEqual(
                getSafeErrorDiagnostic(null),
                UNKNOWN_DIAGNOSTIC
            );

            assert.deepEqual(
                getSafeErrorDiagnostic(undefined),
                UNKNOWN_DIAGNOSTIC
            );
        });

        it("handles ordinary objects", () => {
            assert.deepEqual(
                getSafeErrorDiagnostic({
                    message: SECRET,
                    stack: SECRET,
                }),
                UNKNOWN_DIAGNOSTIC
            );
        });

        it("preserves allowlisted codes on ordinary objects", () => {
            assert.deepEqual(
                getSafeErrorDiagnostic({
                    code: "ECONNREFUSED",
                    message: SECRET,
                }),
                {
                    category: "UnknownError",
                    code: "ECONNREFUSED",
                }
            );
        });
    });

    // ======================================
    // SENSITIVE INFORMATION PROTECTION
    // ======================================

    describe("Sensitive information protection", () => {
        it("excludes raw error messages and stack traces", () => {
            const error = new Error(SECRET);

            error.stack = `Synthetic stack: ${SECRET}`;

            const diagnostic =
                getSafeErrorDiagnostic(error);

            assert.deepEqual(diagnostic, {
                category: "Error",
                code: "UNKNOWN_ERROR",
            });

            assert.ok(
                !JSON.stringify(diagnostic).includes(SECRET)
            );
        });

        it("excludes error causes", () => {
            const error = new Error(
                "Outer error",
                {
                    cause: new Error(SECRET),
                }
            );

            const diagnostic =
                getSafeErrorDiagnostic(error);

            assert.deepEqual(diagnostic, {
                category: "Error",
                code: "UNKNOWN_ERROR",
            });

            assert.ok(
                !JSON.stringify(diagnostic).includes(SECRET)
            );
        });

        it("excludes custom error names and properties", () => {
            const error = Object.assign(
                new Error(SECRET),
                {
                    name: SECRET,
                    password: SECRET,
                    connectionString: SECRET,
                    metadata: {
                        token: SECRET,
                    },
                    code: "P1000",
                }
            );

            const diagnostic =
                getSafeErrorDiagnostic(error);

            assert.deepEqual(diagnostic, {
                category: "Error",
                code: "P1000",
            });

            assert.ok(
                !JSON.stringify(diagnostic).includes(SECRET)
            );
        });
    });

    // ======================================
    // DEFENSIVE PROPERTY INSPECTION
    // ======================================

    describe("Defensive property inspection", () => {
        it("does not invoke error code getters", () => {
            let getterCalls = 0;

            const error = new Error(SECRET);

            Object.defineProperty(error, "code", {
                get() {
                    getterCalls++;

                    return SECRET;
                },
            });

            assert.deepEqual(
                getSafeErrorDiagnostic(error),
                {
                    category: "Error",
                    code: "UNKNOWN_ERROR",
                }
            );

            assert.equal(getterCalls, 0);
        });

        it("does not invoke sensitive property getters", () => {
            let getterCalls = 0;

            const error = new Error();

            for (const property of [
                "name",
                "message",
                "stack",
                "cause",
            ]) {
                Object.defineProperty(error, property, {
                    configurable: true,
                    get() {
                        getterCalls++;

                        return SECRET;
                    },
                });
            }

            assert.deepEqual(
                getSafeErrorDiagnostic(error),
                {
                    category: "Error",
                    code: "UNKNOWN_ERROR",
                }
            );

            assert.equal(getterCalls, 0);
        });

        it("handles throwing descriptor proxy traps", () => {
            const error = new Proxy(
                new Error(SECRET),
                {
                    getOwnPropertyDescriptor() {
                        throw new Error(SECRET);
                    },
                }
            );

            assert.deepEqual(
                getSafeErrorDiagnostic(error),
                UNKNOWN_DIAGNOSTIC
            );
        });

        it("handles throwing prototype proxy traps", () => {
            const error = new Proxy(
                new Error(SECRET),
                {
                    getPrototypeOf() {
                        throw new Error(SECRET);
                    },
                }
            );

            assert.deepEqual(
                getSafeErrorDiagnostic(error),
                UNKNOWN_DIAGNOSTIC
            );
        });
    });
});
