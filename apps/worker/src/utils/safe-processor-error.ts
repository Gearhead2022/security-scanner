import {
    DelayedError,
    RateLimitError,
    UnrecoverableError,
    WaitingChildrenError,
    WaitingError,
} from "bullmq";

// ==========================================
// CONTROLLED ERROR MESSAGES
// ==========================================

const PROCESSOR_FAILURE_MESSAGE =
    "Scan job failed during queue processing";

const RATE_LIMIT_MESSAGE =
    "bullmq:rateLimitExceeded";

// ==========================================
// SAFE ERROR STACK
// ==========================================

function removeStackTrace<T extends Error>(
    error: T
): T {
    error.stack = undefined;

    return error;
}

// ==========================================
// RATE LIMIT CONTROL-FLOW VALIDATION
// ==========================================

function isRateLimitControlError(
    error: unknown
): error is RateLimitError {
    if (!(error instanceof RateLimitError)) {
        return false;
    }

    const descriptor =
        Object.getOwnPropertyDescriptor(
            error,
            "message"
        );

    return (
        descriptor !== undefined &&
        Object.hasOwn(descriptor, "value") &&
        descriptor.value === RATE_LIMIT_MESSAGE
    );
}

// ==========================================
// GENERIC PROCESSOR FAILURE
// ==========================================

function createGenericProcessorError(): Error {
    return removeStackTrace(
        new Error(PROCESSOR_FAILURE_MESSAGE)
    );
}

// ==========================================
// SAFE PROCESSOR ERROR
// ==========================================

export function createSafeProcessorError(
    error: unknown
): Error {
    try {
        // Rate limiting is message-based in BullMQ.
        // Preserve only recognized control-flow errors.

        if (isRateLimitControlError(error)) {
            return removeStackTrace(
                new RateLimitError()
            );
        }

        if (error instanceof DelayedError) {
            return removeStackTrace(
                new DelayedError()
            );
        }

        if (error instanceof WaitingChildrenError) {
            return removeStackTrace(
                new WaitingChildrenError()
            );
        }

        if (error instanceof WaitingError) {
            return removeStackTrace(
                new WaitingError()
            );
        }

        if (error instanceof UnrecoverableError) {
            return removeStackTrace(
                new UnrecoverableError(
                    PROCESSOR_FAILURE_MESSAGE
                )
            );
        }
    } catch {
        // Defensive fallback for unexpected error objects.
        return createGenericProcessorError();
    }

    return createGenericProcessorError();
}