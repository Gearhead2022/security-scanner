"use server";

import { revalidatePath } from "next/cache";

import {
    createProjectSchema,
    updateProjectSchema,
    projectIdSchema,
} from "@repo/shared";

import {
    createProject,
    updateProject,
    deleteProject,
} from "@/lib/api/projects";
import { ApiError } from "@/lib/api/client";

export interface ProjectActionState {
    success: boolean;
    error: string | null;
    fieldErrors?: {
        name?: string[];
        description?: string[];
    };
}

export async function createProjectAction(
    _previousState: ProjectActionState,
    formData: FormData
): Promise<ProjectActionState> {

    const validation = createProjectSchema.safeParse({
        name: formData.get("name"),
        description: formData.get("description") || null,
    });

    if (!validation.success) {
        return {
            success: false,
            error: "Please correct the highlighted fields.",
            fieldErrors: validation.error.flatten().fieldErrors,
        };
    }

    try {
        await createProject(validation.data);
    } catch (error) {
        if (error instanceof ApiError) {
            return {
                success: false,
                error: error.message,
            };
        }

        console.error("[CREATE PROJECT]", error);

        return {
            success: false,
            error: "Unable to create project. Please try again.",
        };
    }

    revalidatePath("/projects");

    return {
        success: true,
        error: null,
    };
}

export async function updateProjectAction(
    _previousState: ProjectActionState,
    formData: FormData
): Promise<ProjectActionState> {

    const idValidation = projectIdSchema.safeParse(
        formData.get("id")
    );

    if (!idValidation.success) {
        return {
            success: false,
            error: "Invalid project ID.",
        };
    }

    const validation = updateProjectSchema.safeParse({
        name: formData.get("name"),
        description: formData.get("description") || null,
    });

    if (!validation.success) {
        return {
            success: false,
            error: "Please correct the highlighted fields.",
            fieldErrors: validation.error.flatten().fieldErrors,
        };
    }

    try {
        await updateProject(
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

        console.error("[UPDATE PROJECT]", error);

        return {
            success: false,
            error: "Unable to update project. Please try again.",
        };
    }

    revalidatePath("/projects");

    return {
        success: true,
        error: null,
    };
}

export async function deleteProjectAction(
    _previousState: ProjectActionState,
    formData: FormData
): Promise<ProjectActionState> {

    const validation = projectIdSchema.safeParse(
        formData.get("id")
    );

    if (!validation.success) {
        return {
            success: false,
            error: "Invalid project ID.",
        };
    }

    try {
        await deleteProject(validation.data);
    } catch (error) {
        if (error instanceof ApiError) {
            return {
                success: false,
                error: error.message,
            };
        }

        console.error("[DELETE PROJECT]", error);

        return {
            success: false,
            error: "Unable to delete project. Please try again.",
        };
    }

    revalidatePath("/projects");

    return {
        success: true,
        error: null,
    };
}