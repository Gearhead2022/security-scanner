
import type { RequestHandler } from "express";
import { scanQueue } from "./scan.queue.js";

export const scanQueueHealthController: RequestHandler =
    async (_req, res) => {
        const counts = await scanQueue.getJobCounts(
            "waiting",
            "active",
            "completed",
            "failed",
            "delayed"
        );

        res.status(200).json({
            success: true,
            message: "Scan queue connection healthy",
            data: {
                queue: scanQueue.name,
                status: "connected",
                counts,
            },
        });
    };
