
import type {
    ErrorRequestHandler,
} from "express";

import { ZodError } from "zod";
import { AppError } from "../errors/app-error.js";

export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {

    if (error instanceof ZodError) {
        res.status(400).json({
            success: false,
            code: "VALIDATION_ERROR",
            message: "Invalid request data",
            errors: error.issues.map((issue) => ({
                path: issue.path.join("."),
                message: issue.message,
            })),
        });
        return;
    }

    if (error instanceof AppError) {
        res.status(error.statusCode).json({
            success: false,
            code: error.code,
            message: error.message,
        });
        return;
    }

    console.error("Unhandled API error:", error);

    res.status(500).json({
        success: false,
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error",
    });
};
