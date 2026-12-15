
import type { RequestHandler } from "express";

import {
    createScanTargetSchema,
    updateScanTargetSchema,
    scanTargetIdSchema,
    projectIdSchema,
} from "@repo/shared";

import * as targetService from "./scan-target.service.js";

import { parseRequest } from "../../utils/parse-request.js";

export const createScanTargetController: RequestHandler = async (
    req,
    res
) => {
    const data = parseRequest(createScanTargetSchema, req.body);

    const target = await targetService.createScanTargetService(data);

    res.status(201).json({
        success: true,
        message: "Scan target created successfully",
        data: target,
    });
};

export const listScanTargetsController: RequestHandler = async (
    req,
    res
) => {
    const rawProjectId = req.query.projectId;

    const projectId =
        rawProjectId === undefined
            ? undefined
            : parseRequest(projectIdSchema, rawProjectId);

    const targets = await targetService.listScanTargetsService(
        projectId
    );

    res.status(200).json({
        success: true,
        data: targets,
    });
};

export const getScanTargetController: RequestHandler = async (
    req,
    res
) => {
    const id = parseRequest(scanTargetIdSchema, req.params.id);

    const target = await targetService.getScanTargetService(id);

    res.status(200).json({
        success: true,
        data: target,
    });
};

export const updateScanTargetController: RequestHandler = async (
    req,
    res
) => {
    const id = parseRequest(scanTargetIdSchema, req.params.id);
    const data = parseRequest(updateScanTargetSchema, req.body);

    const target = await targetService.updateScanTargetService(
        id,
        data
    );

    res.status(200).json({
        success: true,
        message: "Scan target updated successfully",
        data: target,
    });
};

export const deleteScanTargetController: RequestHandler = async (
    req,
    res
) => {
    const id = parseRequest(scanTargetIdSchema, req.params.id);

    await targetService.deleteScanTargetService(id);

    res.status(200).json({
        success: true,
        message: "Scan target deleted successfully",
    });
};
