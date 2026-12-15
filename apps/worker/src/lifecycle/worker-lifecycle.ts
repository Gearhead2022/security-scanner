import { getSafeErrorDiagnostic } from "@repo/shared";

// ==========================================
// CLEANUP CONTRACTS
// ==========================================

export type CleanupStepName =
    | "worker"
    | "persistence"
    | "redis"
    | "database";

export interface CleanupStep {
    name: CleanupStepName;
    execute: () => Promise<void>;
}

export interface CleanupStepResult {
    name: CleanupStepName;
    success: boolean;
}

export interface CleanupSummary {
    success: boolean;
    completed: number;
    failed: number;
    results: CleanupStepResult[];
}

export interface CleanupCoordinator {
    cleanup: () => Promise<CleanupSummary>;
    isShuttingDown: () => boolean;
}

// ==========================================
// CLEANUP COORDINATOR
// ==========================================

export function createCleanupCoordinator(
    steps: readonly CleanupStep[]
): CleanupCoordinator {
    const cleanupSteps = [...steps];

    let cleanupPromise: Promise<CleanupSummary> | undefined;

    async function executeCleanup(): Promise<CleanupSummary> {
        const results: CleanupStepResult[] = [];

        for (const step of cleanupSteps) {
            try {
                await step.execute();

                results.push({
                    name: step.name,
                    success: true,
                });
            } catch (error: unknown) {
                results.push({
                    name: step.name,
                    success: false,
                });

                console.error(
                    "[WORKER LIFECYCLE] Cleanup step failed:",
                    {
                        step: step.name,
                        error: getSafeErrorDiagnostic(error),
                    }
                );
            }
        }

        const completed = results.filter(
            (result) => result.success
        ).length;

        const failed = results.length - completed;

        return {
            success: failed === 0,
            completed,
            failed,
            results,
        };
    }

    function cleanup(): Promise<CleanupSummary> {
        if (!cleanupPromise) {
            cleanupPromise = Promise.resolve().then(
                executeCleanup
            );
        }

        return cleanupPromise;
    }

    function isShuttingDown(): boolean {
        return cleanupPromise !== undefined;
    }

    return {
        cleanup,
        isShuttingDown,
    };
}