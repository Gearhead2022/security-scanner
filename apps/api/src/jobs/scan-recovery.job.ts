
import cron from "node-cron";

import {
    reconcileScanJobsService,
} from "../modules/scan-jobs/scan-job-recovery.service.js";

let isRunning = false;

export function startScanRecoveryJob(): void {
    cron.schedule("*/5 * * * *", async () => {
        if (isRunning) {
            console.warn(
                "[SCAN RECOVERY] Previous reconciliation still running"
            );
            return;
        }

        isRunning = true;

        try {
            console.log("[SCAN RECOVERY] Starting reconciliation");

            const result = await reconcileScanJobsService();

            console.log("[SCAN RECOVERY] Completed:", {
                checked: result.checked,
                recoveredCompleted: result.recoveredCompleted,
                recoveredFailed: result.recoveredFailed,
                missing: result.missing,
                inconsistent: result.inconsistent,
            });
        } catch (error) {
            console.error("[SCAN RECOVERY] Failed:", error);
        } finally {
            isRunning = false;
        }
    });

    console.log(
        "[SCAN RECOVERY] Scheduler started (every 5 minutes)"
    );
}
