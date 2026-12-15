"use server";

import { redirect } from "next/navigation";

import {
    isSupportedTargetType,
} from "@repo/shared";

import {
    getScanTargets,
} from "@/lib/api/scan-targets";

// ==========================================
// TYPES
// ==========================================

export interface RunScanState {
    error: string | null;
}

interface CreateScanJobResponse {
    success: boolean;

    data?: {
        id: string;
    };
}

// ==========================================
// RUN SCAN ACTION
// ==========================================

export async function runScanAction(
    _previousState: RunScanState,
    formData: FormData
): Promise<RunScanState> {
    const targetId = formData.get("targetId");

    if (
        typeof targetId !== "string" ||
        !targetId
    ) {
        return {
            error: "Please select a scan target.",
        };
    }

    let scanJobId: string;

    try {
        const targets = await getScanTargets();

        // Find the requested target.
        const target = targets.find(
            (target) => target.id === targetId
        );

        // Validate target existence.
        if (!target) {
            return {
                error: "Scan target not found.",
            };
        }

        // Validate target activity.
        if (!target.isActive) {
            return {
                error: "Cannot scan an inactive target.",
            };
        }

        // Validate platform-level target support.
        if (!isSupportedTargetType(target.type)) {
            return {
                error: "This scan target type is not supported.",
            };
        }

        const apiBaseUrl =
            process.env.API_BASE_URL ??
            "http://127.0.0.1:5008/api";

        const response = await fetch(
            `${apiBaseUrl}/scan-jobs`,
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                },

                body: JSON.stringify({
                    targetId,
                }),

                cache: "no-store",
            }
        );

        if (!response.ok) {
            return {
                error: `Unable to queue scan (HTTP ${response.status}).`,
            };
        }

        const result =
            (await response.json()) as CreateScanJobResponse;

        if (!result.success || !result.data?.id) {
            return {
                error: "The API returned an invalid scan job response.",
            };
        }

        scanJobId = result.data.id;
    } catch (error) {
        console.error(
            "[RUN SCAN] Submission failed:",
            error
        );

        return {
            error: "Unable to contact the scanner API. Please try again.",
        };
    }

    // Keep redirect outside try/catch.
    redirect(`/scans/${scanJobId}`);
}