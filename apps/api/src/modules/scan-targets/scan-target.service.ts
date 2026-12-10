
import type {
    CreateScanTargetInput,
    UpdateScanTargetInput,
} from "@repo/shared";

import { AppError } from "../../errors/app-error.js";
import * as targetRepository from "./scan-target.repository.js";
import * as projectRepository from "../projects/project.repository.js";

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

export async function createScanTargetService(
    data: CreateScanTargetInput
) {
    const project = await projectRepository.findProjectById(
        data.projectId
    );

    if (!project) {
        throw new AppError(
            404,
            "Project not found",
            "PROJECT_NOT_FOUND"
        );
    }

    try {
        return await targetRepository.createScanTarget(data);
    } catch (error) {
        if (isPrismaError(error, "P2003")) {
            throw new AppError(
                404,
                "Project not found",
                "PROJECT_NOT_FOUND"
            );
        }

        throw error;
    }
}

export async function listScanTargetsService(
    projectId?: string
) {
    if (projectId) {
        const project = await projectRepository.findProjectById(
            projectId
        );

        if (!project) {
            throw new AppError(
                404,
                "Project not found",
                "PROJECT_NOT_FOUND"
            );
        }
    }

    return targetRepository.findAllScanTargets(projectId);
}

export async function getScanTargetService(id: string) {
    const target = await targetRepository.findScanTargetById(id);

    if (!target) {
        throw new AppError(
            404,
            "Scan target not found",
            "SCAN_TARGET_NOT_FOUND"
        );
    }

    return target;
}

export async function updateScanTargetService(
    id: string,
    data: UpdateScanTargetInput
) {
    await getScanTargetService(id);

    try {
        return await targetRepository.updateScanTarget(
            id,
            data
        );
    } catch (error) {
        if (isPrismaError(error, "P2025")) {
            throw new AppError(
                404,
                "Scan target not found",
                "SCAN_TARGET_NOT_FOUND"
            );
        }

        throw error;
    }
}

export async function deleteScanTargetService(id: string) {
    await getScanTargetService(id);

    const scanJobCount = await targetRepository.countScanJobs(
        id
    );

    if (scanJobCount > 0) {
        throw new AppError(
            409,
            "Cannot delete a target with existing scan history",
            "SCAN_TARGET_HAS_HISTORY"
        );
    }

    try {
        await targetRepository.deleteScanTarget(id);
    } catch (error) {
        if (isPrismaError(error, "P2003")) {
            throw new AppError(
                409,
                "Cannot delete a target with existing scan history",
                "SCAN_TARGET_HAS_HISTORY"
            );
        }

        if (isPrismaError(error, "P2025")) {
            throw new AppError(
                404,
                "Scan target not found",
                "SCAN_TARGET_NOT_FOUND"
            );
        }

        throw error;
    }

    return { deleted: true };
}
