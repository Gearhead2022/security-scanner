
import type {
    ScannerAdapter,
    ScannerContext,
    ScannerName,
    ScannerResult,
} from "@repo/scanner-contracts";

import { ScannerRegistry } from "../registry/scanner.registry.js";

export class ScannerOrchestrator {
    constructor(
        private readonly registry: ScannerRegistry
    ) { }

    async execute(
        context: ScannerContext,
        scannerNames: ScannerName[]
    ): Promise<ScannerResult[]> {
        const results: ScannerResult[] = [];

        // Execute sequentially for now.
        // Concurrency can be configured later.
        for (const scannerName of [...new Set(scannerNames)]) {
            const scanner = this.registry.get(scannerName);

            if (!scanner) {
                results.push(
                    this.createFailureResult(
                        scannerName,
                        "Scanner is not registered"
                    )
                );
                continue;
            }

            if (
                !scanner.supportedTargets.includes(
                    context.target.type
                )
            ) {
                results.push(
                    this.createFailureResult(
                        scannerName,
                        "Scanner does not support this target type"
                    )
                );
                continue;
            }

            let available = false;

            try {
                available = await scanner.isAvailable();
            } catch (error) {
                results.push(
                    this.createFailureResult(
                        scannerName,
                        this.getErrorMessage(error)
                    )
                );
                continue;
            }

            if (!available) {
                results.push(
                    this.createFailureResult(
                        scannerName,
                        "Scanner is not available"
                    )
                );
                continue;
            }

            try {
                const result = await scanner.execute(context);
                results.push(result);
            } catch (error) {
                results.push(
                    this.createFailureResult(
                        scannerName,
                        this.getErrorMessage(error)
                    )
                );
            }
        }

        return results;
    }

    private createFailureResult(
        scanner: ScannerName,
        message: string
    ): ScannerResult {
        const now = new Date();

        return {
            scanner,
            success: false,
            findings: [],
            startedAt: now,
            finishedAt: now,
            errorMessage: message,
        };
    }

    private getErrorMessage(error: unknown): string {
        return error instanceof Error
            ? error.message
            : "Unknown scanner error";
    }
}
