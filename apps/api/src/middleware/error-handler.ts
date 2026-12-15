
import type { ErrorRequestHandler } from "express";

import { getSafeErrorDiagnostic } from "@repo/shared";

import { AppError } from "../errors/app-error.js";

import {
    RequestValidationError,
} from "../errors/request-validation-error.js";

// ==========================================
// REQUEST PARSER ERROR CONTRACT
// ==========================================

interface RequestParserError {
    statusCode: number;
    code: string;
    message: string;
}

// ==========================================
// SAFE ERROR PROPERTY INSPECTION
// ==========================================

function getErrorDataProperty(
    error: object,
    property: string
): unknown {
    try {
        let current: object | null = error;

        const visited = new Set<object>();

        while (
            current !== null &&
            current !== Object.prototype &&
            visited.size < 10
        ) {
            if (visited.has(current)) {
                return undefined;
            }

            visited.add(current);

            const descriptor =
                Object.getOwnPropertyDescriptor(
                    current,
                    property
                );

            if (descriptor) {
                return Object.hasOwn(descriptor, "value")
                    ? descriptor.value
                    : undefined;
            }

            current = Object.getPrototypeOf(current);
        }

        return undefined;
    } catch {
        return undefined;
    }
}

// ==========================================
// REQUEST PARSER ERROR CLASSIFICATION
// ==========================================

function getRequestParserError(
    error: unknown
): RequestParserError | null {
    if (
        typeof error !== "object" ||
        error === null
    ) {
        return null;
    }

    const type = getErrorDataProperty(
        error,
        "type"
    );

    const status = getErrorDataProperty(
        error,
        "status"
    );

    const statusCode = getErrorDataProperty(
        error,
        "statusCode"
    );

    // ======================================
    // MALFORMED JSON REQUEST
    // ======================================

    if (
        type === "entity.parse.failed" &&
        status === 400 &&
        (statusCode === undefined || statusCode === 400)
    ) {
        return {
            statusCode: 400,
            code: "INVALID_JSON",
            message: "Invalid JSON request body",
        };
    }

    // ======================================
    // OVERSIZED REQUEST
    // ======================================

    if (
        type === "entity.too.large" &&
        status === 413 &&
        (statusCode === undefined || statusCode === 413)
    ) {
        return {
            statusCode: 413,
            code: "PAYLOAD_TOO_LARGE",
            message: "Request body is too large",
        };
    }

    return null;
}

// ==========================================
// CENTRALIZED ERROR HANDLER
// ==========================================

export const errorHandler: ErrorRequestHandler = (
    error: unknown,
    _req,
    res,
    next
) => {
    // ======================================
    // RESPONSE ALREADY STARTED
    // ======================================

    if (res.headersSent) {
        console.error(
            "[API] Error after response started:",
            getSafeErrorDiagnostic(error)
        );

        next(new Error("Response processing failed"));

        return;
    }

    // ======================================
    // REQUEST PARSER ERRORS
    // ======================================

    const parserError = getRequestParserError(error);

    if (parserError) {
        res.status(parserError.statusCode).json({
            success: false,
            code: parserError.code,
            message: parserError.message,
        });

        return;
    }

    // ======================================
    // REQUEST VALIDATION ERRORS
    // ======================================

    if (error instanceof RequestValidationError) {
        res.status(error.statusCode).json({
            success: false,
            code: error.code,
            message: error.message,
            errors: error.errors,
        });

        return;
    }

    // ======================================
    // CONTROLLED APPLICATION ERRORS
    // ======================================

    if (error instanceof AppError) {
        res.status(error.statusCode).json({
            success: false,
            code: error.code,
            message: error.message,
        });

        return;
    }

    // ======================================
    // UNEXPECTED INTERNAL ERRORS
    // ======================================

    console.error(
        "[API] Unhandled error:",
        getSafeErrorDiagnostic(error)
    );

    res.status(500).json({
        success: false,
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error",
    });
};
