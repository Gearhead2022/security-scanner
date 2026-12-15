// ==========================================
// PENDING OPERATION CONTRACT
// ==========================================

export interface PendingOperationTracker {
    track: <T>(operation: Promise<T>) => Promise<T>;
    drain: () => Promise<void>;
    size: () => number;
}

// ==========================================
// PENDING OPERATION TRACKER
// ==========================================

export function createPendingOperationTracker():
    PendingOperationTracker {

    const pending = new Set<Promise<unknown>>();

    function track<T>(
        operation: Promise<T>
    ): Promise<T> {
        pending.add(operation);

        const remove = (): void => {
            pending.delete(operation);
        };

        void operation.then(remove, remove);

        return operation;
    }

    async function drain(): Promise<void> {
        while (pending.size > 0) {
            await Promise.allSettled([...pending]);
        }
    }

    function size(): number {
        return pending.size;
    }

    return {
        track,
        drain,
        size,
    };
}