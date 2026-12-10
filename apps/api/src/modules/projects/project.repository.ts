
import { prisma } from "../../config/database.js";

import type {
    CreateProjectInput,
    UpdateProjectInput,
} from "@repo/shared";

/**
 * Create a new project.
 */
export async function createProject(
    data: CreateProjectInput
) {
    return prisma.project.create({
        data,
    });
}

/**
 * Retrieve all projects.
 */
export async function findAllProjects() {
    return prisma.project.findMany({
        orderBy: {
            createdAt: "desc",
        },
    });
}

/**
 * Retrieve a project by ID.
 */
export async function findProjectById(id: string) {
    return prisma.project.findUnique({
        where: { id },
    });
}

/**
 * Update an existing project.
 */
export async function updateProject(
    id: string,
    data: UpdateProjectInput
) {
    return prisma.project.update({
        where: { id },
        data,
    });
}

/**
 * Delete a project.
 */
export async function deleteProject(id: string) {
    return prisma.project.delete({
        where: { id },
    });
}

/**
 * Count scan targets belonging to a project.
 */
export async function countProjectTargets(
    projectId: string
) {
    return prisma.scanTarget.count({
        where: { projectId },
    });
}
