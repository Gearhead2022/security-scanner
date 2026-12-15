import type {
    Request,
    Response,
    NextFunction,
} from "express";

import type {
    DashboardOverviewResponse,
} from "@repo/shared";

import {
    getDashboardOverviewService,
} from "./dashboard.service.js";

// ==========================================
// GET DASHBOARD OVERVIEW
// ==========================================

export async function getDashboardOverviewController(
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const overview =
            await getDashboardOverviewService();

        const response: DashboardOverviewResponse = {
            success: true,
            data: overview,
        };

        res.status(200).json(response);
    } catch (error) {
        next(error);
    }
}