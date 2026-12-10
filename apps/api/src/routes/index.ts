
import { Router } from "express";

import { APP_NAME, type HealthResponse } from "@repo/shared";
import { prisma } from "../config/database.js";
import projectRoutes from "../modules/projects/project.routes.js";
import scanTargetRoutes from "../modules/scan-targets/scan-target.routes.js";
import { scanQueueHealthController } from "../queues/scan-queue.controller.js";
import { testScanQueueController } from "../queues/scan-queue-test.controller.js";
import scanJobRoutes from "../modules/scan-jobs/scan-job.routes.js";

const router = Router();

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

router.use("/projects", projectRoutes);
router.use("/scan-targets", scanTargetRoutes);

// Temporary development endpoint
router.post("/dev/test-scan-queue", testScanQueueController);

router.use("/scan-jobs", scanJobRoutes);

router.get("/health/queue", scanQueueHealthController);

export default router;
