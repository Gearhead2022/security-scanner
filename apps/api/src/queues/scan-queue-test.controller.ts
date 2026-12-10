
import type { RequestHandler } from "express";
import { randomUUID } from "node:crypto";

import { enqueueScanJob } from "./scan-queue.service.js";

export const testScanQueueController: RequestHandler =
    async (_req, res) => {
        const scanJobId = randomUUID();
        const targetId = randomUUID();

        const job = await enqueueScanJob(
            scanJobId,
            targetId
        );

        res.status(202).json({
            success: true,
            message: "Test scan job queued successfully",
            data: {
                jobId: job.id,
                scanJobId,
                targetId,
            },
        });
    };
