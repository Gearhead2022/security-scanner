import type {
    CreateProjectInput,
    UpdateProjectInput,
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
   PROJECT TYPE
========================================== */

export interface Project {
    id: string;
    name: string;
    description: string | null;
    createdAt: string;
    updatedAt: string;
}

/* ==========================================
   GET ALL PROJECTS
========================================== */

export async function getProjects(): Promise<Project[]> {
    const response = await apiGet<ApiResponse<Project[]>>(
        "/projects"
    );

    return response.data;
}

/* ==========================================
   GET PROJECT BY ID
========================================== */

export async function getProject(
    id: string
): Promise<Project> {
    const response = await apiGet<ApiResponse<Project>>(
        `/projects/${encodeURIComponent(id)}`
    );

    return response.data;
}

/* ==========================================
   CREATE PROJECT
========================================== */

export async function createProject(
    data: CreateProjectInput
): Promise<Project> {
    const response = await apiPost<ApiResponse<Project>>(
        "/projects",
        data
    );

    return response.data;
}

/* ==========================================
   UPDATE PROJECT
========================================== */

export async function updateProject(
    id: string,
    data: UpdateProjectInput
): Promise<Project> {
    const response = await apiPatch<ApiResponse<Project>>(
        `/projects/${encodeURIComponent(id)}`,
        data
    );

    return response.data;
}

/* ==========================================
   DELETE PROJECT
========================================== */

export async function deleteProject(
    id: string
): Promise<ApiMutationResponse> {
    return apiDelete<ApiMutationResponse>(
        `/projects/${encodeURIComponent(id)}`
    );
}