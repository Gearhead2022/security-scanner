
import { prisma } from "../../config/database.js";
import { scanQueue } from "../../queues/scan.queue.js";

import {
    reconcileScanJobs,
    type RecoverySummary,
} from "./scan-job-recovery.core.js";

// ==========================================
// PRODUCTION RECOVERY SERVICE
// ==========================================

export function reconcileScanJobsService():
    Promise<RecoverySummary> {

    return reconcileScanJobs({
        prisma,
        scanQueue,
    });
}
