
import { Router } from "express";

import {
    createScanTargetController,
    listScanTargetsController,
    getScanTargetController,
    updateScanTargetController,
    deleteScanTargetController,
} from "./scan-target.controller.js";

const router = Router();

router.post("/", createScanTargetController);
router.get("/", listScanTargetsController);
router.get("/:id", getScanTargetController);
router.patch("/:id", updateScanTargetController);
router.delete("/:id", deleteScanTargetController);

export default router;
