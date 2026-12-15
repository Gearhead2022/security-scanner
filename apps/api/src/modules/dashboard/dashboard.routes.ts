import { Router } from "express";

import {
    getDashboardOverviewController,
} from "./dashboard.controller.js";

const router = Router();

// ==========================================
// DASHBOARD OVERVIEW
// ==========================================

router.get(
    "/overview",
    getDashboardOverviewController
);

export default router;