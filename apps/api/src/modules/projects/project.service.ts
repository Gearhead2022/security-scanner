
import type {
    CreateProjectInput,
    UpdateProjectInput,
} from "@repo/shared";

import { AppError } from "../../errors/app-error.js";

import * as projectRepository from "./project.repository.js";

export async function createProjectService(
    data: CreateProjectInput
) {
    return projectRepository.createProject(data);
}

export async function listProjectsService() {
    return projectRepository.findAllProjects();
}

export async function getProjectService(id: string) {
    const project = await projectRepository.findProjectById(id);

    if (!project) {
        throw new AppError(
            404,
            "Project not found",
            "PROJECT_NOT_FOUND"
        );
    }

    return project;
}

export async function updateProjectService(
    id: string,
    data: UpdateProjectInput
) {
    await getProjectService(id);

    try {
        return await projectRepository.updateProject(id, data);
    } catch (error) {
        // The project may have been deleted after our lookup.
        if (isPrismaError(error, "P2025")) {
            throw new AppError(
                404,
                "Project not found",
                "PROJECT_NOT_FOUND"
            );
        }

        throw error;
    }
}

export async function deleteProjectService(id: string) {
    await getProjectService(id);

    const targetCount =
        await projectRepository.countProjectTargets(id);

    if (targetCount > 0) {
        throw new AppError(
            409,
            "Cannot delete a project with existing scan targets",
            "PROJECT_HAS_TARGETS"
        );
    }

    try {
        await projectRepository.deleteProject(id);
    } catch (error) {
        if (isPrismaError(error, "P2003")) {
            throw new AppError(
                409,
                "Cannot delete a project with existing scan targets",
                "PROJECT_HAS_TARGETS"
            );
        }

        if (isPrismaError(error, "P2025")) {
            throw new AppError(
                404,
                "Project not found",
                "PROJECT_NOT_FOUND"
            );
        }

        throw error;
    }

    return { deleted: true };
}

function isPrismaError(
    error: unknown,
    code: string
): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === code
    );
}
