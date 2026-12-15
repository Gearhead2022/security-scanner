
import type { RequestHandler } from "express";
import { z } from "zod";

import {
    createScanJobSchema,
    scanJobIdSchema,
    scanTargetIdSchema,
} from "@repo/shared";

import * as scanJobService from "./scan-job.service.js";

import { parseRequest } from "../../utils/parse-request.js";

export const createScanJobController: RequestHandler =
    async (req, res) => {
        const { targetId } = parseRequest(
            createScanJobSchema,
            req.body
        );

        const job = await scanJobService.requestScanService(
            targetId
        );

        res.status(202).json({
            success: true,
            message: "Scan job queued successfully",
            data: job,
        });
    };

export const listScanJobsController: RequestHandler =
    async (req, res) => {
        const rawTargetId = req.query.targetId;

        const targetId =
            rawTargetId === undefined
                ? undefined
                : parseRequest(scanTargetIdSchema, rawTargetId);

        const jobs = await scanJobService.listScanJobsService(
            targetId
        );

        res.status(200).json({
            success: true,
            data: jobs,
        });
    };

export const getScanJobController: RequestHandler =
    async (req, res) => {
        const id = parseRequest(
            scanJobIdSchema,
            req.params.id
        );

        const job = await scanJobService.getScanJobService(id);

        res.status(200).json({
            success: true,
            data: job,
        });
    };


export const getScanJobExecutionsController: RequestHandler =
    async (req, res) => {
        const scanJobId = parseRequest(
            scanJobIdSchema,
            req.params.id
        );

        const executions =
            await scanJobService.getScanJobExecutionsService(
                scanJobId
            );

        res.status(200).json({
            success: true,
            data: executions,
        });
    };

const findingsQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),

    limit: z.coerce.number().int().min(1).max(100).default(20),

    severity: z.enum([
        "CRITICAL",
        "HIGH",
        "MEDIUM",
        "LOW",
        "INFO",
        "UNKNOWN",
    ]).optional(),

    scanner: z.enum([
        "GITLEAKS",
        "TRIVY",
        "SEMGREP",
        "OSV_SCANNER",
        "CLAMAV",
        "OWASP_ZAP",
    ]).optional(),
});


export const getScanJobFindingsController: RequestHandler =
    async (req, res) => {
        const scanJobId = parseRequest(
            scanJobIdSchema,
            req.params.id
        );

        const {
            page,
            limit,
            severity,
            scanner,
        } = parseRequest(
            findingsQuerySchema,
            req.query
        );

        const result =
            await scanJobService.getScanJobFindingsService(
                scanJobId,
                page,
                limit,
                severity,
                scanner
            );

        res.status(200).json({
            success: true,
            data: result.findings,
            pagination: result.pagination,
        });
    };
