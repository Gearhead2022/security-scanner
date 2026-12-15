import { Router } from "express";

import {
    createScanJobController,
    listScanJobsController,
    getScanJobController,
    getScanJobExecutionsController,
    getScanJobFindingsController,
} from "./scan-job.controller.js";

const router = Router();

// ==========================================
// SCAN JOB ROUTES
// ==========================================

router.post("/", createScanJobController);

router.get("/", listScanJobsController);

router.get("/:id", getScanJobController);

router.get(
    "/:id/executions",
    getScanJobExecutionsController
);

router.get(
    "/:id/findings",
    getScanJobFindingsController
);

export default router;
