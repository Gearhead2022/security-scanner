import { AppError } from "../../errors/app-error.js";

import { findScanTargetById } from "../scan-targets/scan-target.repository.js";

import { enqueueScanJob } from "../../queues/scan-queue.service.js";

import * as scanJobRepository from "./scan-job.repository.js";

import type { ScannerName } from "@repo/scanner-contracts";

import { isSupportedTargetType } from "@repo/shared";

// ==========================================
// REQUEST SCAN
// ==========================================

export async function requestScanService(
    targetId: string
) {
    const target = await findScanTargetById(targetId);

    // Validate target existence.
    if (!target) {
        throw new AppError(
            404,
            "Scan target not found",
            "SCAN_TARGET_NOT_FOUND"
        );
    }

    // Validate target activity.
    if (!target.isActive) {
        throw new AppError(
            409,
            "Cannot scan an inactive target",
            "SCAN_TARGET_INACTIVE"
        );
    }

    // Validate platform-level target support.
    if (!isSupportedTargetType(target.type)) {
        throw new AppError(
            422,
            `Scanning is not supported for target type: ${target.type}`,
            "SCAN_TARGET_UNSUPPORTED"
        );
    }

    // Create persistent scan history first.
    const scanJob = await scanJobRepository.createScanJob(
        target.id
    );

    try {
        await enqueueScanJob(
            scanJob.id,
            target.id
        );
    } catch (error) {
        // Queue submission failed. Record the failure
        // instead of leaving the job pending indefinitely.
        await scanJobRepository.markScanJobFailed(
            scanJob.id,
            "Failed to enqueue scan job"
        );

        throw new AppError(
            503,
            "Scan queue is currently unavailable",
            "SCAN_QUEUE_UNAVAILABLE"
        );
    }

    return scanJob;
}

// ==========================================
// GET SCAN JOB
// ==========================================

export async function getScanJobService(
    id: string
) {
    const job =
        await scanJobRepository.findScanJobById(id);

    if (!job) {
        throw new AppError(
            404,
            "Scan job not found",
            "SCAN_JOB_NOT_FOUND"
        );
    }

    return job;
}

// ==========================================
// LIST SCAN JOBS
// ==========================================

export async function listScanJobsService(
    targetId?: string
) {
    return scanJobRepository.findAllScanJobs(
        targetId
    );
}

// ==========================================
// GET SCANNER EXECUTIONS
// ==========================================

export async function getScanJobExecutionsService(
    scanJobId: string
) {
    // Reuse the existing 404 handling.
    await getScanJobService(scanJobId);

    return scanJobRepository.findScannerExecutionsByScanJobId(
        scanJobId
    );
}

// ==========================================
// GET SCAN FINDINGS
// ==========================================

export async function getScanJobFindingsService(
    scanJobId: string,
    page: number,
    limit: number,
    severity?:
        | "CRITICAL"
        | "HIGH"
        | "MEDIUM"
        | "LOW"
        | "INFO"
        | "UNKNOWN",
    scanner?: ScannerName
) {
    await getScanJobService(scanJobId);

    return scanJobRepository.findFindingsByScanJobId(
        scanJobId,
        page,
        limit,
        severity,
        scanner
    );
}