
import { Router } from "express";

import {
    createScanJobController,
    listScanJobsController,
    getScanJobController,
    getScanJobExecutionsController,
    getScanJobFindingsController
} from "./scan-job.controller.js";

import {
    reconcileScanJobsController,
} from "./scan-job-recovery.controller.js";

const router = Router();

router.post("/", createScanJobController);
router.get("/", listScanJobsController);

// Development-only administrative route.
// Do not expose publicly without authentication and authorization.
router.post("/reconcile", reconcileScanJobsController);

router.get("/:id", getScanJobController);
router.get("/:id/executions", getScanJobExecutionsController);
router.get("/:id/findings", getScanJobFindingsController);

export default router;
