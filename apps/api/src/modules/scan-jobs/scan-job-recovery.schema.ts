import { z } from "zod";

// ==========================================
// RECOVERABLE SCAN STATUS
// ==========================================

export const recoverableScanStatusSchema = z.enum([
    "COMPLETED",
    "PARTIAL",
    "FAILED",
]);

// ==========================================
// WORKER RESULT VALIDATION
// ==========================================

export const scanRecoveryResultSchema = z
    .object({
        success: z.boolean(),

        scanJobId: z.uuid(),

        status: recoverableScanStatusSchema,

        scannersExecuted: z.number().int().positive(),

        succeeded: z.number().int().nonnegative(),

        failed: z.number().int().nonnegative(),

        skipped: z.literal(false).optional(),
    })
    .superRefine((result, ctx) => {
        // Verify scanner execution totals.
        if (
            result.succeeded + result.failed !==
            result.scannersExecuted
        ) {
            ctx.addIssue({
                code: "custom",
                path: ["scannersExecuted"],
                message: "Scanner execution totals are inconsistent",
            });
        }

        // Derive the expected final scan status.
        const expectedStatus =
            result.failed === 0
                ? "COMPLETED"
                : result.succeeded === 0
                    ? "FAILED"
                    : "PARTIAL";

        if (result.status !== expectedStatus) {
            ctx.addIssue({
                code: "custom",
                path: ["status"],
                message: "Scan status does not match execution results",
            });
        }

        // Verify the overall success indicator.
        if (result.success !== (result.failed === 0)) {
            ctx.addIssue({
                code: "custom",
                path: ["success"],
                message: "Success indicator does not match execution results",
            });
        }
    });

// ==========================================
// INFERRED TYPES
// ==========================================

export type RecoverableScanStatus = z.infer<
    typeof recoverableScanStatusSchema
>;

export type ScanRecoveryResult = z.infer<
    typeof scanRecoveryResultSchema
>;
