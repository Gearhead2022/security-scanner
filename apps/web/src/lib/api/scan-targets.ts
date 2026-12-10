import type {
    CreateScanTargetInput,
    UpdateScanTargetInput,
    TargetType,
} from "@repo/shared";

import {
    apiGet,
    apiPost,
    apiPatch,
    apiDelete,
} from "./client";

import type {
    ApiResponse,
    ApiMutationResponse,
} from "./client";

/* ==========================================
   SCAN TARGET TYPE
========================================== */

export interface ScanTarget {
    id: string;
    projectId: string;
    name: string;
    type: TargetType;
    location: string;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

/* ==========================================
   GET ALL SCAN TARGETS
========================================== */

export async function getScanTargets(
    projectId?: string
): Promise<ScanTarget[]> {
    const params = new URLSearchParams();

    if (projectId) {
        params.set("projectId", projectId);
    }

    const query = params.toString();

    const endpoint = query
        ? `/scan-targets?${query}`
        : "/scan-targets";

    const response =
        await apiGet<ApiResponse<ScanTarget[]>>(
            endpoint
        );

    return response.data;
}

/* ==========================================
   GET SCAN TARGET BY ID
========================================== */

export async function getScanTarget(
    id: string
): Promise<ScanTarget> {
    const response =
        await apiGet<ApiResponse<ScanTarget>>(
            `/scan-targets/${encodeURIComponent(id)}`
        );

    return response.data;
}

/* ==========================================
   CREATE SCAN TARGET
========================================== */

export async function createScanTarget(
    data: CreateScanTargetInput
): Promise<ScanTarget> {
    const response =
        await apiPost<ApiResponse<ScanTarget>>(
            "/scan-targets",
            data
        );

    return response.data;
}

/* ==========================================
   UPDATE SCAN TARGET
========================================== */

export async function updateScanTarget(
    id: string,
    data: UpdateScanTargetInput
): Promise<ScanTarget> {
    const response =
        await apiPatch<ApiResponse<ScanTarget>>(
            `/scan-targets/${encodeURIComponent(id)}`,
            data
        );

    return response.data;
}

/* ==========================================
   DELETE SCAN TARGET
========================================== */

export async function deleteScanTarget(
    id: string
): Promise<ApiMutationResponse> {
    return apiDelete<ApiMutationResponse>(
        `/scan-targets/${encodeURIComponent(id)}`
    );
}