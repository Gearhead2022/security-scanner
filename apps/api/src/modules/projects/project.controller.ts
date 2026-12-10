
import type { RequestHandler } from "express";

import {
    createProjectSchema,
    updateProjectSchema,
    projectIdSchema,
} from "@repo/shared";

import * as projectService from "./project.service.js";

export const createProjectController: RequestHandler = async (
    req,
    res
) => {
    const data = createProjectSchema.parse(req.body);

    const project = await projectService.createProjectService(data);

    res.status(201).json({
        success: true,
        message: "Project created successfully",
        data: project,
    });
};

export const listProjectsController: RequestHandler = async (
    _req,
    res
) => {
    const projects = await projectService.listProjectsService();

    res.status(200).json({
        success: true,
        data: projects,
    });
};

export const getProjectController: RequestHandler = async (
    req,
    res
) => {
    const id = projectIdSchema.parse(req.params.id);

    const project = await projectService.getProjectService(id);

    res.status(200).json({
        success: true,
        data: project,
    });
};

export const updateProjectController: RequestHandler = async (
    req,
    res
) => {
    const id = projectIdSchema.parse(req.params.id);
    const data = updateProjectSchema.parse(req.body);

    const project = await projectService.updateProjectService(
        id,
        data
    );

    res.status(200).json({
        success: true,
        message: "Project updated successfully",
        data: project,
    });
};

export const deleteProjectController: RequestHandler = async (
    req,
    res
) => {
    const id = projectIdSchema.parse(req.params.id);

    await projectService.deleteProjectService(id);

    res.status(200).json({
        success: true,
        message: "Project deleted successfully",
    });
};
