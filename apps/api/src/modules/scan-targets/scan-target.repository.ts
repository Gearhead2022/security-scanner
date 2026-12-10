
import { prisma } from "../../config/database.js";

import type {
    CreateScanTargetInput,
    UpdateScanTargetInput,
} from "@repo/shared";

export async function createScanTarget(
    data: CreateScanTargetInput
) {
    return prisma.scanTarget.create({
        data,
    });
}

export async function findAllScanTargets(
    projectId?: string
) {
    return prisma.scanTarget.findMany({
        where: projectId ? { projectId } : undefined,
        orderBy: {
            createdAt: "desc",
        },
    });
}

export async function findScanTargetById(id: string) {
    return prisma.scanTarget.findUnique({
        where: { id },
    });
}

export async function updateScanTarget(
    id: string,
    data: UpdateScanTargetInput
) {
    return prisma.scanTarget.update({
        where: { id },
        data,
    });
}

export async function deleteScanTarget(id: string) {
    return prisma.scanTarget.delete({
        where: { id },
    });
}

export async function countScanJobs(
    targetId: string
) {
    return prisma.scanJob.count({
        where: { targetId },
    });
}
