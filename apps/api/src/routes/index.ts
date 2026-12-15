import { Router } from "express";

import {
    APP_NAME,
    type HealthResponse,
} from "@repo/shared";

import { prisma } from "../config/database.js";

import projectRoutes from "../modules/projects/project.routes.js";
import scanTargetRoutes from "../modules/scan-targets/scan-target.routes.js";
import scanJobRoutes from "../modules/scan-jobs/scan-job.routes.js";
import dashboardRoutes from "../modules/dashboard/dashboard.routes.js";

import {
    scanQueueHealthController,
} from "../queues/scan-queue.controller.js";

const router = Router();

// ==========================================
// API HEALTH
// ==========================================

router.get("/health", (_req, res) => {
    const response: HealthResponse = {
        success: true,

        message: `${APP_NAME} API is running`,

        data: {
            status: "healthy",
        },
    };

    res.status(200).json(response);
});

// ==========================================
// DATABASE HEALTH
// ==========================================

router.get("/health/database", async (_req, res, next) => {
    try {
        await prisma.$queryRaw`SELECT 1`;

        res.json({
            success: true,

            message: "Database connection healthy",

            data: {
                database: "MySQL",
                status: "connected",
            },
        });
    } catch (error) {
        next(error);
    }
});

// ==========================================
// APPLICATION ROUTES
// ==========================================

router.use("/projects", projectRoutes);

router.use("/scan-targets", scanTargetRoutes);

router.use("/scan-jobs", scanJobRoutes);

router.use("/dashboard", dashboardRoutes);

// ==========================================
// QUEUE HEALTH
// ==========================================

router.get("/health/queue", scanQueueHealthController);

export default router;
