
import cron from "node-cron";

import {
    reconcileScanJobsService,
} from "../modules/scan-jobs/scan-job-recovery.service.js";

// ==========================================
// SCHEDULER STATE
// ==========================================

let isRunning = false;

// ==========================================
// START SCAN RECOVERY SCHEDULER
// ==========================================

export function startScanRecoveryJob(): void {
    cron.schedule("*/5 * * * *", async () => {
        if (isRunning) {
            console.warn(
                "[SCAN RECOVERY] Previous reconciliation still running"
            );

            return;
        }

        isRunning = true;

        const startedAt = Date.now();

        try {
            console.log(
                "[SCAN RECOVERY] Starting reconciliation"
            );

            const result =
                await reconcileScanJobsService();

            const recoveredTotal =
                result.recoveredCompleted +
                result.recoveredPartial +
                result.recoveredFailed;

            // ==================================
            // RECOVERY SUMMARY
            // ==================================

            console.info(
                "[SCAN RECOVERY] Completed:",
                {
                    checked: result.checked,

                    recoveredCompleted:
                        result.recoveredCompleted,

                    recoveredPartial:
                        result.recoveredPartial,

                    recoveredFailed:
                        result.recoveredFailed,

                    recoveredTotal,

                    missing: result.missing,

                    inconsistent: result.inconsistent,

                    unchanged: result.unchanged,

                    durationMs:
                        Date.now() - startedAt,
                }
            );

            // ==================================
            // INVESTIGATION DETAILS
            // ==================================

            const investigations =
                result.details.filter(
                    (detail) =>
                        detail.action === "investigate"
                );

            if (investigations.length > 0) {
                console.warn(
                    "[SCAN RECOVERY] Investigation required:",
                    {
                        count: investigations.length,

                        details: investigations.map(
                            (detail) => ({
                                scanJobId:
                                    detail.scanJobId,

                                databaseStatus:
                                    detail.databaseStatus,

                                queueState:
                                    detail.queueState,

                                reason:
                                    detail.reason,
                            })
                        ),
                    }
                );
            }
        } catch {
            console.error(
                "[SCAN RECOVERY] Reconciliation failed"
            );
        } finally {
            isRunning = false;
        }
    });

    console.log(
        "[SCAN RECOVERY] Scheduler started (every 5 minutes)"
    );
}
