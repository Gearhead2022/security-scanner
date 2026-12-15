import type { z } from "zod";

import {
    RequestValidationError,
    type RequestValidationIssue,
} from "../errors/request-validation-error.js";

// ==========================================
// ALLOWED REQUEST FIELDS
// ==========================================

const ALLOWED_REQUEST_FIELDS: ReadonlySet<string> =
    new Set([
        "id",
        "projectId",
        "targetId",
        "name",
        "description",
        "type",
        "location",
        "isActive",
        "page",
        "limit",
        "severity",
        "scanner",
    ]);

// ==========================================
// SAFE VALIDATION PATH
// ==========================================

function getSafeValidationPath(
    path: readonly PropertyKey[]
): string {
    if (path.length === 0) {
        return "";
    }

    if (
        path.length === 1 &&
        typeof path[0] === "string" &&
        ALLOWED_REQUEST_FIELDS.has(path[0])
    ) {
        return path[0];
    }

    return "";
}

// ==========================================
// SAFE VALIDATION MESSAGE
// ==========================================

function getSafeValidationMessage(
    issue: z.ZodIssue
): string {
    switch (issue.code) {
        case "invalid_type":
            return "Invalid value type";

        case "invalid_format":
            return "Invalid value format";

        case "invalid_value":
            return "Invalid value";

        case "too_small":
            return "Value is below the allowed minimum";

        case "too_big":
            return "Value exceeds the allowed maximum";

        case "unrecognized_keys":
            return "Unexpected fields were provided";

        case "custom":
            return "Validation requirement was not satisfied";

        default:
            return "Invalid input";
    }
}

// ==========================================
// PARSE REQUEST
// ==========================================

export function parseRequest<T extends z.ZodType>(
    schema: T,
    input: unknown
): z.output<T> {
    const result = schema.safeParse(input);

    if (result.success) {
        return result.data;
    }

    const errors: RequestValidationIssue[] =
        result.error.issues.map((issue) => ({
            path: getSafeValidationPath(issue.path),
            message: getSafeValidationMessage(issue),
        }));

    throw new RequestValidationError(errors);
}