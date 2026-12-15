import {
    dashboardOverviewResponseSchema,
    type DashboardOverview,
} from "@repo/shared";

import { apiGet } from "./client";

// ==========================================
// GET DASHBOARD OVERVIEW
// ==========================================

export async function getDashboardOverview(): Promise<DashboardOverview> {
    const response = await apiGet<unknown>(
        "/dashboard/overview"
    );

    const validatedResponse =
        dashboardOverviewResponseSchema.parse(response);

    return validatedResponse.data;
}