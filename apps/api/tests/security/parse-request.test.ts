
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { z } from "zod";

import {
    createProjectSchema,
    updateProjectSchema,
    createScanTargetSchema,
    createScanJobSchema,
    projectIdSchema,
} from "@repo/shared";

import {
    RequestValidationError,
    type RequestValidationIssue,
} from "../../src/errors/request-validation-error.js";

import {
    parseRequest,
} from "../../src/utils/parse-request.js";

// ==========================================
// TEST FIXTURES
// ==========================================

const SECRET = "TEST_SECRET_VALUE";

const VALID_ID =
    "123e4567-e89b-42d3-a456-426614174000";

// ==========================================
// VALIDATION ASSERTION HELPER
// ==========================================

function assertValidationError(
    action: () => unknown,
    expectedIssues: readonly RequestValidationIssue[]
): void {
    assert.throws(action, (error: unknown) => {
        assert.ok(
            error instanceof RequestValidationError
        );

        assert.equal(error.name, "RequestValidationError");
        assert.equal(error.statusCode, 400);
        assert.equal(error.code, "VALIDATION_ERROR");
        assert.equal(error.message, "Validation failed");

        assert.deepEqual(
            error.errors,
            expectedIssues
        );

        const serialized = JSON.stringify({
            name: error.name,
            statusCode: error.statusCode,
            code: error.code,
            message: error.message,
            errors: error.errors,
        });

        assert.ok(
            !serialized.includes(SECRET),
            "Validation response contains sensitive information"
        );

        return true;
    });
}

// ==========================================
// REQUEST VALIDATION TESTS
// ==========================================

describe("Request validation security", () => {
    // ======================================
    // VALID REQUESTS
    // ======================================

    describe("Valid requests", () => {
        it("accepts a valid UUID", () => {
            assert.equal(
                parseRequest(
                    projectIdSchema,
                    VALID_ID
                ),
                VALID_ID
            );
        });

        it("accepts a valid scan job request", () => {
            assert.deepEqual(
                parseRequest(
                    createScanJobSchema,
                    {
                        targetId: VALID_ID,
                    }
                ),
                {
                    targetId: VALID_ID,
                }
            );
        });

        it("preserves schema transformations", () => {
            assert.deepEqual(
                parseRequest(
                    createProjectSchema,
                    {
                        name: "  Security Scanner  ",
                        description: "  Local project  ",
                    }
                ),
                {
                    name: "Security Scanner",
                    description: "Local project",
                }
            );
        });

        it("preserves default values", () => {
            const schema = z.object({
                page: z.number().default(1),
                limit: z.number().default(20),
            });

            assert.deepEqual(
                parseRequest(schema, {}),
                {
                    page: 1,
                    limit: 20,
                }
            );
        });

        it("preserves type coercion", () => {
            const schema = z.object({
                page: z.coerce.number().int().min(1),
                limit: z.coerce.number().int().min(1),
            });

            assert.deepEqual(
                parseRequest(schema, {
                    page: "2",
                    limit: "50",
                }),
                {
                    page: 2,
                    limit: 50,
                }
            );
        });

        it("preserves optional and nullable fields", () => {
            assert.deepEqual(
                parseRequest(createProjectSchema, {
                    name: "Security Scanner",
                }),
                {
                    name: "Security Scanner",
                }
            );

            assert.deepEqual(
                parseRequest(createProjectSchema, {
                    name: "Security Scanner",
                    description: null,
                }),
                {
                    name: "Security Scanner",
                    description: null,
                }
            );
        });
    });

    // ======================================
    // INVALID REQUESTS
    // ======================================

    describe("Invalid requests", () => {
        it("rejects an invalid root UUID", () => {
            assertValidationError(
                () => parseRequest(
                    projectIdSchema,
                    SECRET
                ),
                [
                    {
                        path: "",
                        message: "Invalid value format",
                    },
                ]
            );
        });

        it("rejects an invalid target UUID", () => {
            assertValidationError(
                () => parseRequest(
                    createScanJobSchema,
                    {
                        targetId: SECRET,
                    }
                ),
                [
                    {
                        path: "targetId",
                        message: "Invalid value format",
                    },
                ]
            );
        });

        it("rejects missing required fields", () => {
            assertValidationError(
                () => parseRequest(
                    createScanJobSchema,
                    {}
                ),
                [
                    {
                        path: "targetId",
                        message: "Invalid value type",
                    },
                ]
            );
        });

        it("rejects values below the allowed minimum", () => {
            assertValidationError(
                () => parseRequest(
                    createProjectSchema,
                    {
                        name: "A",
                    }
                ),
                [
                    {
                        path: "name",
                        message:
                            "Value is below the allowed minimum",
                    },
                ]
            );
        });

        it("rejects values above the allowed maximum", () => {
            assertValidationError(
                () => parseRequest(
                    createProjectSchema,
                    {
                        name: "A".repeat(151),
                    }
                ),
                [
                    {
                        path: "name",
                        message:
                            "Value exceeds the allowed maximum",
                    },
                ]
            );
        });

        it("rejects invalid enum values", () => {
            assertValidationError(
                () => parseRequest(
                    createScanTargetSchema,
                    {
                        projectId: VALID_ID,
                        name: "Test Target",
                        type: SECRET,
                        location: "/tmp/test-target",
                    }
                ),
                [
                    {
                        path: "type",
                        message: "Invalid value",
                    },
                ]
            );
        });

        it("rejects empty project updates", () => {
            assertValidationError(
                () => parseRequest(
                    updateProjectSchema,
                    {}
                ),
                [
                    {
                        path: "",
                        message:
                            "Validation requirement was not satisfied",
                    },
                ]
            );
        });

        it("returns multiple sanitized validation issues", () => {
            const schema = z.object({
                name: z.string().min(2),
                page: z.number().min(1),
            });

            assertValidationError(
                () => parseRequest(schema, {
                    name: "",
                    page: 0,
                }),
                [
                    {
                        path: "name",
                        message:
                            "Value is below the allowed minimum",
                    },
                    {
                        path: "page",
                        message:
                            "Value is below the allowed minimum",
                    },
                ]
            );
        });
    });

    // ======================================
    // SENSITIVE INFORMATION PROTECTION
    // ======================================

    describe("Sensitive information protection", () => {
        it("excludes unexpected field names and values", () => {
            assertValidationError(
                () => parseRequest(
                    createScanJobSchema,
                    {
                        targetId: VALID_ID,
                        [SECRET]: SECRET,
                    }
                ),
                [
                    {
                        path: "",
                        message:
                            "Unexpected fields were provided",
                    },
                ]
            );
        });

        it("excludes custom Zod error messages", () => {
            const schema = z.object({
                name: z.string().refine(
                    () => false,
                    {
                        message: SECRET,
                    }
                ),
            });

            assertValidationError(
                () => parseRequest(schema, {
                    name: SECRET,
                }),
                [
                    {
                        path: "name",
                        message:
                            "Validation requirement was not satisfied",
                    },
                ]
            );
        });

        it("excludes non-allowlisted validation paths", () => {
            const schema = z.object({
                [SECRET]: z.string(),
            });

            assertValidationError(
                () => parseRequest(schema, {
                    [SECRET]: 123,
                }),
                [
                    {
                        path: "",
                        message: "Invalid value type",
                    },
                ]
            );
        });

        it("excludes nested validation paths", () => {
            const schema = z.object({
                name: z.object({
                    [SECRET]: z.string(),
                }),
            });

            assertValidationError(
                () => parseRequest(schema, {
                    name: {
                        [SECRET]: 123,
                    },
                }),
                [
                    {
                        path: "",
                        message: "Invalid value type",
                    },
                ]
            );
        });

        it("excludes numeric array validation paths", () => {
            const schema = z.array(z.string());

            assertValidationError(
                () => parseRequest(schema, [123]),
                [
                    {
                        path: "",
                        message: "Invalid value type",
                    },
                ]
            );
        });

        it("uses a controlled fallback for other issue codes", () => {
            const schema = z.union([
                z.string(),
                z.number(),
            ]);

            assertValidationError(
                () => parseRequest(schema, {
                    value: SECRET,
                }),
                [
                    {
                        path: "",
                        message: "Invalid input",
                    },
                ]
            );
        });
    });

    // ======================================
    // UNEXPECTED INTERNAL ERRORS
    // ======================================

    describe("Unexpected internal errors", () => {
        it("preserves unexpected schema execution errors", () => {
            const internalError = new Error(SECRET);

            const schema = z.string().transform(() => {
                throw internalError;
            });

            assert.throws(
                () => parseRequest(schema, "valid"),
                (error: unknown) => {
                    assert.equal(error, internalError);

                    assert.ok(
                        !(error instanceof RequestValidationError)
                    );

                    return true;
                }
            );
        });
    });
});
