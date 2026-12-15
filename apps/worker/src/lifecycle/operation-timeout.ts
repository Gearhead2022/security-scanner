// ==========================================
// OPERATION TIMEOUT ERROR
// ==========================================

export class OperationTimeoutError extends Error {
    constructor() {
        super("Operation exceeded its allowed timeout");

        this.name = "OperationTimeoutError";
    }
}

// ==========================================
// BOUNDED OPERATION
// ==========================================

export async function withOperationTimeout<T>(
    operation: () => Promise<T>,
    timeoutMs: number
): Promise<T> {
    if (
        !Number.isSafeInteger(timeoutMs) ||
        timeoutMs <= 0 ||
        timeoutMs > 2_147_483_647
    ) {
        throw new RangeError("Invalid operation timeout");
    }

    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

    try {
        const timeoutPromise = new Promise<never>(
            (_, reject) => {
                timeoutHandle = setTimeout(() => {
                    reject(new OperationTimeoutError());
                }, timeoutMs);
            }
        );

        const operationPromise = Promise.resolve().then(
            operation
        );

        return await Promise.race([
            operationPromise,
            timeoutPromise,
        ]);
    } finally {
        if (timeoutHandle !== undefined) {
            clearTimeout(timeoutHandle);
        }
    }
}