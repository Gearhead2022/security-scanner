
import type { RequestHandler } from "express";

import {
    reconcileScanJobsService,
} from "./scan-job-recovery.service.js";

export const reconcileScanJobsController: RequestHandler =
    async (_req, res) => {
        const result = await reconcileScanJobsService();

        res.status(200).json({
            success: true,
            message: "Scan job reconciliation completed",
            data: result,
        });
    };
