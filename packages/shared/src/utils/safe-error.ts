// ==========================================
// SAFE ERROR CATEGORIES
// ==========================================

export type SafeErrorCategory =
    | "Error"
    | "TypeError"
    | "RangeError"
    | "SyntaxError"
    | "ReferenceError"
    | "UnknownError";

// ==========================================
// ALLOWED ERROR CODES
// ==========================================

const SAFE_ERROR_CODES = [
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

export type SafeErrorCode =
    | (typeof SAFE_ERROR_CODES)[number]
    | "UNKNOWN_ERROR";

const allowedErrorCodes: ReadonlySet<string> =
    new Set(SAFE_ERROR_CODES);

// ==========================================
// SAFE DIAGNOSTIC CONTRACT
// ==========================================

export interface SafeErrorDiagnostic {
    category: SafeErrorCategory;
    code: SafeErrorCode;
}

// ==========================================
// ERROR CATEGORY
// ==========================================

function getErrorCategory(
    error: unknown
): SafeErrorCategory {
    if (error instanceof TypeError) {
        return "TypeError";
    }

    if (error instanceof RangeError) {
        return "RangeError";
    }

    if (error instanceof SyntaxError) {
        return "SyntaxError";
    }

    if (error instanceof ReferenceError) {
        return "ReferenceError";
    }

    if (error instanceof Error) {
        return "Error";
    }

    return "UnknownError";
}

// ==========================================
// SAFE ERROR CODE
// ==========================================

function getSafeErrorCode(
    error: unknown
): SafeErrorCode {
    if (
        typeof error !== "object" ||
        error === null
    ) {
        return "UNKNOWN_ERROR";
    }

    const descriptor =
        Object.getOwnPropertyDescriptor(
            error,
            "code"
        );

    const code: unknown = descriptor?.value;

    if (
        typeof code !== "string" ||
        !allowedErrorCodes.has(code)
    ) {
        return "UNKNOWN_ERROR";
    }

    return code as SafeErrorCode;
}

// ==========================================
// PUBLIC DIAGNOSTIC UTILITY
// ==========================================

export function getSafeErrorDiagnostic(
    error: unknown
): SafeErrorDiagnostic {
    try {
        return {
            category: getErrorCategory(error),
            code: getSafeErrorCode(error),
        };
    } catch {
        return {
            category: "UnknownError",
            code: "UNKNOWN_ERROR",
        };
    }
}