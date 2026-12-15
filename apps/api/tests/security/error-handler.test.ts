
import assert from "node:assert/strict";

import {
    describe,
    it,
    before,
    after,
    beforeEach,
    afterEach,
    mock,
} from "node:test";

import type { Server } from "node:http";

import express, {
    type ErrorRequestHandler,
} from "express";

import { z } from "zod";

import {
    AppError,
} from "../../src/errors/app-error.js";

import {
    RequestValidationError,
} from "../../src/errors/request-validation-error.js";

import {
    parseRequest,
} from "../../src/utils/parse-request.js";

import {
    errorHandler,
} from "../../src/middleware/error-handler.js";

// ==========================================
// TEST FIXTURES
// ==========================================

const SECRET = "TEST_SECRET_VALUE";

const INTERNAL_ERROR_RESPONSE = {
    success: false,
    code: "INTERNAL_SERVER_ERROR",
    message: "Internal server error",
};

const INVALID_JSON_RESPONSE = {
    success: false,
    code: "INVALID_JSON",
    message: "Invalid JSON request body",
};

const PAYLOAD_TOO_LARGE_RESPONSE = {
    success: false,
    code: "PAYLOAD_TOO_LARGE",
    message: "Request body is too large",
};

// ==========================================
// ISOLATED TEST SERVER
// ==========================================

let server: Server;

let baseUrl: string;

const capturedLogs: unknown[][] = [];

const delegatedErrors: unknown[] = [];

let getterCalls = 0;

// ==========================================
// TEST APPLICATION
// ==========================================

function createTestApp() {
    const app = express();

    app.disable("x-powered-by");

    app.use(express.json({
        limit: "1kb",
    }));

    // ======================================
    // SUCCESSFUL REQUEST
    // ======================================

    app.post("/valid", (_req, res) => {
        res.status(200).json({
            success: true,
        });
    });

    // ======================================
    // CONTROLLED APPLICATION ERROR
    // ======================================

    app.get("/application-error", () => {
        throw new AppError(
            404,
            "Project not found",
            "PROJECT_NOT_FOUND"
        );
    });

    // ======================================
    // CONTROLLED VALIDATION ERROR
    // ======================================

    app.get("/validation-error", () => {
        throw new RequestValidationError([
            {
                path: "targetId",
                message: "Invalid value format",
            },
        ]);
    });

    // ======================================
    // REQUEST VALIDATION INTEGRATION
    // ======================================

    app.post("/validate", (req, res) => {
        const schema = z.strictObject({
            targetId: z.uuid(),
        });

        const data = parseRequest(
            schema,
            req.body
        );

        res.status(200).json({
            success: true,
            data,
        });
    });

    // ======================================
    // UNEXPECTED INTERNAL ERROR
    // ======================================

    app.get("/internal-error", () => {
        const error = Object.assign(
            new Error(SECRET, {
                cause: new Error(SECRET),
            }),
            {
                code: "ECONNREFUSED",
                password: SECRET,
                connectionString: SECRET,
            }
        );

        error.stack = `Synthetic stack: ${SECRET}`;

        throw error;
    });

    // ======================================
    // INTERNAL ZOD ERROR
    // ======================================

    app.get("/internal-zod-error", () => {
        const schema = z.string().refine(
            () => false,
            {
                message: SECRET,
            }
        );

        schema.parse("internal-value");
    });

    // ======================================
    // PRIMITIVE EXCEPTION
    // ======================================

    app.get("/primitive-error", () => {
        throw SECRET;
    });

    // ======================================
    // INHERITED PARSER STATUS
    // ======================================

    app.get("/inherited-parser-error", () => {
        const prototype = Object.create(
            Error.prototype
        );

        Object.defineProperties(prototype, {
            status: {
                value: 413,
            },
            statusCode: {
                value: 413,
            },
        });

        const error = new Error(SECRET);

        Object.setPrototypeOf(
            error,
            prototype
        );

        Object.defineProperty(error, "type", {
            value: "entity.too.large",
        });

        throw error;
    });

    // ======================================
    // UNRECOGNIZED PARSER ERROR
    // ======================================

    app.get("/unknown-parser-error", () => {
        throw Object.assign(
            new Error(SECRET),
            {
                type: "unknown.parser.error",
                status: 400,
                statusCode: 400,
            }
        );
    });

    // ======================================
    // CONTRADICTORY PARSER STATUS
    // ======================================

    app.get("/parser-status-mismatch", () => {
        throw Object.assign(
            new Error(SECRET),
            {
                type: "entity.too.large",
                status: 413,
                statusCode: 400,
            }
        );
    });

    // ======================================
    // INCORRECT PARSER STATUS
    // ======================================

    app.get("/incorrect-parser-status", () => {
        throw Object.assign(
            new Error(SECRET),
            {
                type: "entity.parse.failed",
                status: 500,
                statusCode: 500,
            }
        );
    });

    // ======================================
    // PARSER PROPERTY GETTER
    // ======================================

    app.get("/parser-getter", () => {
        const error = Object.assign(
            new Error(SECRET),
            {
                status: 413,
                statusCode: 413,
            }
        );

        Object.defineProperty(error, "type", {
            get() {
                getterCalls++;

                return "entity.too.large";
            },
        });

        throw error;
    });

    // ======================================
    // RESPONSE ALREADY STARTED
    // ======================================

    app.get("/headers-sent", (_req, res, next) => {
        res.status(200);

        res.setHeader(
            "Content-Type",
            "text/plain"
        );

        res.write("Response started");

        next(
            Object.assign(
                new Error(SECRET),
                {
                    code: "EPIPE",
                }
            )
        );
    });

    // ======================================
    // PRODUCTION ERROR MIDDLEWARE
    // ======================================

    app.use(errorHandler);

    // ======================================
    // TEST-ONLY DELEGATION HANDLER
    // ======================================

    const delegationHandler: ErrorRequestHandler = (
        error,
        _req,
        res,
        _next
    ) => {
        delegatedErrors.push(error);

        if (res.headersSent) {
            res.end();

            return;
        }

        res.status(500).json({
            success: false,
            code: "UNEXPECTED_DELEGATION",
        });
    };

    app.use(delegationHandler);

    return app;
}

// ==========================================
// HTTP ASSERTION HELPERS
// ==========================================

async function assertJsonResponse(
    path: string,
    expectedStatus: number,
    expectedBody: unknown,
    options?: RequestInit
): Promise<void> {
    const response = await fetch(
        `${baseUrl}${path}`,
        {
            ...options,
            signal: AbortSignal.timeout(5000),
        }
    );

    const body = await response.text();

    assert.equal(
        response.status,
        expectedStatus
    );

    assert.match(
        response.headers.get("content-type") ?? "",
        /application\/json/i
    );

    assert.deepEqual(
        JSON.parse(body),
        expectedBody
    );

    assert.ok(
        !body.includes(SECRET),
        "HTTP response contains sensitive information"
    );
}

function assertNoSensitiveLogs(): void {
    assert.ok(
        !JSON.stringify(capturedLogs).includes(SECRET),
        "Error logs contain sensitive information"
    );
}

// ==========================================
// ERROR MIDDLEWARE SECURITY TESTS
// ==========================================

describe("Centralized error middleware security", {
    concurrency: false,
}, () => {
    // ======================================
    // SERVER LIFECYCLE
    // ======================================


    before(async () => {
        const app = createTestApp();

        await new Promise<void>((resolve, reject) => {
            server = app.listen(
                0,
                "127.0.0.1",
                (error?: Error) => {
                    if (error) {
                        reject(error);

                        return;
                    }

                    resolve();
                }
            );
        });

        const address = server.address();

        assert.ok(
            address &&
            typeof address !== "string"
        );

        baseUrl =
            `http://127.0.0.1:${address.port}`;
    });

    after(async () => {
        if (!server) {
            return;
        }

        await new Promise<void>((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);

                    return;
                }

                resolve();
            });

            server.closeAllConnections();
        });
    });

    beforeEach(() => {
        capturedLogs.length = 0;

        delegatedErrors.length = 0;

        getterCalls = 0;

        mock.method(
            console,
            "error",
            (...args: unknown[]) => {
                capturedLogs.push(args);
            }
        );
    });

    afterEach(() => {
        mock.restoreAll();
    });

    // ======================================
    // CONTROLLED RESPONSE CONTRACTS
    // ======================================

    describe("Controlled response contracts", () => {
        it("preserves successful requests", async () => {
            await assertJsonResponse(
                "/valid",
                200,
                {
                    success: true,
                },
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        name: "Valid request",
                    }),
                }
            );

            assert.equal(capturedLogs.length, 0);
        });

        it("preserves controlled application errors", async () => {
            await assertJsonResponse(
                "/application-error",
                404,
                {
                    success: false,
                    code: "PROJECT_NOT_FOUND",
                    message: "Project not found",
                }
            );

            assert.equal(capturedLogs.length, 0);
        });

        it("preserves request validation errors", async () => {
            await assertJsonResponse(
                "/validation-error",
                400,
                {
                    success: false,
                    code: "VALIDATION_ERROR",
                    message: "Validation failed",
                    errors: [
                        {
                            path: "targetId",
                            message: "Invalid value format",
                        },
                    ],
                }
            );

            assert.equal(capturedLogs.length, 0);
        });

        it("sanitizes actual request validation failures", async () => {
            await assertJsonResponse(
                "/validate",
                400,
                {
                    success: false,
                    code: "VALIDATION_ERROR",
                    message: "Validation failed",
                    errors: [
                        {
                            path: "targetId",
                            message: "Invalid value format",
                        },
                    ],
                },
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        targetId: SECRET,
                    }),
                }
            );

            assert.equal(capturedLogs.length, 0);
        });
    });

    // ======================================
    // REQUEST PARSER ERRORS
    // ======================================

    describe("Request parser errors", () => {
        it("returns 400 for malformed JSON", async () => {
            await assertJsonResponse(
                "/valid",
                400,
                INVALID_JSON_RESPONSE,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: `{"name":"${SECRET}",`,
                }
            );

            assert.equal(capturedLogs.length, 0);
        });

        it("returns 413 for oversized JSON", async () => {
            await assertJsonResponse(
                "/valid",
                413,
                PAYLOAD_TOO_LARGE_RESPONSE,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        name: SECRET.repeat(200),
                    }),
                }
            );

            assert.equal(capturedLogs.length, 0);
        });

        it("supports inherited parser status properties", async () => {
            await assertJsonResponse(
                "/inherited-parser-error",
                413,
                PAYLOAD_TOO_LARGE_RESPONSE
            );

            assert.equal(capturedLogs.length, 0);
        });

        it("rejects unrecognized parser error types", async () => {
            await assertJsonResponse(
                "/unknown-parser-error",
                500,
                INTERNAL_ERROR_RESPONSE
            );

            assert.equal(capturedLogs.length, 1);

            assertNoSensitiveLogs();
        });

        it("rejects contradictory parser status properties", async () => {
            await assertJsonResponse(
                "/parser-status-mismatch",
                500,
                INTERNAL_ERROR_RESPONSE
            );

            assert.equal(capturedLogs.length, 1);

            assertNoSensitiveLogs();
        });

        it("rejects incorrect parser status values", async () => {
            await assertJsonResponse(
                "/incorrect-parser-status",
                500,
                INTERNAL_ERROR_RESPONSE
            );

            assert.equal(capturedLogs.length, 1);

            assertNoSensitiveLogs();
        });

        it("does not invoke parser property getters", async () => {
            await assertJsonResponse(
                "/parser-getter",
                500,
                INTERNAL_ERROR_RESPONSE
            );

            assert.equal(getterCalls, 0);

            assert.equal(capturedLogs.length, 1);

            assertNoSensitiveLogs();
        });
    });

    // ======================================
    // INTERNAL ERROR PROTECTION
    // ======================================

    describe("Internal error protection", () => {
        it("returns a generic response for unexpected errors", async () => {
            await assertJsonResponse(
                "/internal-error",
                500,
                INTERNAL_ERROR_RESPONSE
            );

            assert.equal(capturedLogs.length, 1);

            assertNoSensitiveLogs();
        });

        it("logs only controlled diagnostic information", async () => {
            await assertJsonResponse(
                "/internal-error",
                500,
                INTERNAL_ERROR_RESPONSE
            );

            assert.deepEqual(
                capturedLogs,
                [
                    [
                        "[API] Unhandled error:",
                        {
                            category: "Error",
                            code: "ECONNREFUSED",
                        },
                    ],
                ]
            );

            assertNoSensitiveLogs();
        });

        it("treats internal Zod errors as HTTP 500", async () => {
            await assertJsonResponse(
                "/internal-zod-error",
                500,
                INTERNAL_ERROR_RESPONSE
            );

            assert.equal(capturedLogs.length, 1);

            assertNoSensitiveLogs();
        });

        it("handles primitive exceptions safely", async () => {
            await assertJsonResponse(
                "/primitive-error",
                500,
                INTERNAL_ERROR_RESPONSE
            );

            assert.deepEqual(
                capturedLogs,
                [
                    [
                        "[API] Unhandled error:",
                        {
                            category: "UnknownError",
                            code: "UNKNOWN_ERROR",
                        },
                    ],
                ]
            );

            assertNoSensitiveLogs();
        });
    });

    // ======================================
    // HEADERS ALREADY SENT
    // ======================================

    describe("Headers already sent", () => {
        it("delegates a sanitized replacement error", async () => {
            const response = await fetch(
                `${baseUrl}/headers-sent`,
                {
                    signal: AbortSignal.timeout(5000),
                }
            );

            const body = await response.text();

            assert.equal(response.status, 200);

            assert.equal(
                body,
                "Response started"
            );

            assert.equal(
                delegatedErrors.length,
                1
            );

            const delegatedError =
                delegatedErrors[0];

            assert.ok(
                delegatedError instanceof Error
            );

            assert.equal(
                delegatedError.message,
                "Response processing failed"
            );

            assert.equal(
                delegatedError.cause,
                undefined
            );

            assert.ok(
                !(delegatedError.stack ?? "").includes(SECRET)
            );

            assert.deepEqual(
                capturedLogs,
                [
                    [
                        "[API] Error after response started:",
                        {
                            category: "Error",
                            code: "EPIPE",
                        },
                    ],
                ]
            );

            assertNoSensitiveLogs();
        });
    });
});
