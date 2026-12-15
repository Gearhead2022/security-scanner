// ==========================================
// REQUEST VALIDATION ISSUE
// ==========================================

export interface RequestValidationIssue {
    path: string;
    message: string;
}

// ==========================================
// REQUEST VALIDATION ERROR
// ==========================================

export class RequestValidationError extends Error {
    public readonly statusCode = 400;

    public readonly code = "VALIDATION_ERROR";

    constructor(
        public readonly errors: readonly RequestValidationIssue[]
    ) {
        super("Validation failed");

        this.name = "RequestValidationError";

        Object.setPrototypeOf(
            this,
            new.target.prototype
        );
    }
}