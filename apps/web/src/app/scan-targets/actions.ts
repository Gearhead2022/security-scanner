"use server";

import { revalidatePath } from "next/cache";

import {
    createScanTargetSchema,
    updateScanTargetSchema,
    scanTargetIdSchema,
} from "@repo/shared";

import {
    createScanTarget,
    updateScanTarget,
    deleteScanTarget,
} from "@/lib/api/scan-targets";

import { ApiError } from "@/lib/api/client";

export interface ScanTargetActionState {
    success: boolean;
    error: string | null;
    fieldErrors?: {
        projectId?: string[];
        name?: string[];
        type?: string[];
        location?: string[];
        isActive?: string[];
    };
}

/* ==========================================
   CREATE SCAN TARGET
========================================== */

export async function createScanTargetAction(
    _previousState: ScanTargetActionState,
    formData: FormData
): Promise<ScanTargetActionState> {

    const validation = createScanTargetSchema.safeParse({
        projectId: formData.get("projectId"),
        name: formData.get("name"),
        type: formData.get("type"),
        location: formData.get("location"),
        isActive: formData.get("isActive") === "on",
    });

    if (!validation.success) {
        return {
            success: false,
            error: "Please correct the highlighted fields.",
            fieldErrors: validation.error.flatten().fieldErrors,
        };
    }

    try {
        await createScanTarget(validation.data);

    } catch (error) {

        if (error instanceof ApiError) {
            return {
                success: false,
                error: error.message,
            };
        }

        console.error("[CREATE SCAN TARGET]", error);

        return {
            success: false,
            error: "Unable to create scan target. Please try again.",
        };
    }

    revalidatePath("/scan-targets");
    revalidatePath("/projects");
    revalidatePath("/scans");

    return {
        success: true,
        error: null,
    };
}

/* ==========================================
   UPDATE SCAN TARGET
========================================== */

export async function updateScanTargetAction(
    _previousState: ScanTargetActionState,
    formData: FormData
): Promise<ScanTargetActionState> {

    const idValidation = scanTargetIdSchema.safeParse(
        formData.get("id")
    );

    if (!idValidation.success) {
        return {
            success: false,
            error: "Invalid scan target ID.",
        };
    }

    const validation = updateScanTargetSchema.safeParse({
        name: formData.get("name"),
        type: formData.get("type"),
        location: formData.get("location"),
        isActive: formData.get("isActive") === "on",
    });

    if (!validation.success) {
        return {
            success: false,
            error: "Please correct the highlighted fields.",
            fieldErrors: validation.error.flatten().fieldErrors,
        };
    }

    try {
        await updateScanTarget(
            idValidation.data,
            validation.data
        );

    } catch (error) {

        if (error instanceof ApiError) {
            return {
                success: false,
                error: error.message,
            };
        }

        console.error("[UPDATE SCAN TARGET]", error);

        return {
            success: false,
            error: "Unable to update scan target. Please try again.",
        };
    }

    revalidatePath("/scan-targets");
    revalidatePath("/projects");
    revalidatePath("/scans");

    return {
        success: true,
        error: null,
    };
}

/* ==========================================
   DELETE SCAN TARGET
========================================== */

export async function deleteScanTargetAction(
    _previousState: ScanTargetActionState,
    formData: FormData
): Promise<ScanTargetActionState> {

    const validation = scanTargetIdSchema.safeParse(
        formData.get("id")
    );

    if (!validation.success) {
        return {
            success: false,
            error: "Invalid scan target ID.",
        };
    }

    try {
        await deleteScanTarget(validation.data);

    } catch (error) {

        if (error instanceof ApiError) {

            if (error.code === "SCAN_TARGET_HAS_HISTORY") {
                return {
                    success: false,
                    error:
                        "This target has existing scan history and cannot be deleted. Deactivate the target instead.",
                };
            }

            return {
                success: false,
                error: error.message,
            };
        }

        console.error("[DELETE SCAN TARGET]", error);

        return {
            success: false,
            error: "Unable to delete scan target. Please try again.",
        };
    }

    revalidatePath("/scan-targets");
    revalidatePath("/projects");
    revalidatePath("/scans");

    return {
        success: true,
        error: null,
    };
}