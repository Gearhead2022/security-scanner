
import { prisma } from "../../config/database.js";
import type { ScannerName } from "@repo/scanner-contracts";

export function createScanJob(targetId: string) {
    return prisma.scanJob.create({
        data: {
            targetId,
            status: "PENDING",
        },
    });
}

export function findScanJobById(id: string) {
    return prisma.scanJob.findUnique({
        where: { id },
    });
}

export function findAllScanJobs(targetId?: string) {
    return prisma.scanJob.findMany({
        where: targetId ? { targetId } : undefined,
        orderBy: { requestedAt: "desc" },
    });
}

export function markScanJobFailed(
    id: string,
    message: string
) {
    return prisma.scanJob.update({
        where: { id },
        data: {
            status: "FAILED",
            errorMessage: message,
            finishedAt: new Date(),
        },
    });
}

export function findScannerExecutionsByScanJobId(
    scanJobId: string
) {
    return prisma.scannerExecution.findMany({
        where: {
            scanJobId,
        },
        orderBy: {
            startedAt: "asc",
        },
    });
}

export async function findFindingsByScanJobId(
    scanJobId: string,
    page: number,
    limit: number,
    severity?: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO" | "UNKNOWN",
    scanner?: ScannerName
) {
    const where = {
        scannerExecution: {
            scanJobId,

            ...(scanner ? { scanner } : {}),
        },

        ...(severity ? { severity } : {}),
    };

    const [findings, total] = await prisma.$transaction([
        prisma.finding.findMany({
            where,

            include: {
                scannerExecution: {
                    select: {
                        scanner: true,
                    },
                },
            },

            skip: (page - 1) * limit,
            take: limit,

            orderBy: { id: "asc" },
        }),

        prisma.finding.count({ where }),
    ]);

    return {
        findings,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    };
}

