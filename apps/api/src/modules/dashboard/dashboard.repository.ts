import type { Prisma } from "@repo/database";

import {
    dashboardScannerTypeSchema,
    SUPPORTED_TARGET_TYPES,
} from "@repo/shared";

// ==========================================
// DATABASE CLIENT TYPE
// ==========================================

type DashboardDatabaseClient = Prisma.TransactionClient;

// ==========================================
// SUPPORTED ACTIVE TARGET FILTER
// ==========================================

const supportedActiveTargetWhere = {
    isActive: true,

    type: {
        in: [...SUPPORTED_TARGET_TYPES],
    },
} satisfies Prisma.ScanTargetWhereInput;

// ==========================================
// PROJECT STATISTICS
// ==========================================

export function countDashboardProjects(
    db: DashboardDatabaseClient
) {
    return db.project.count();
}

// ==========================================
// TARGET STATISTICS
// ==========================================

export function groupDashboardTargetsByActivity(
    db: DashboardDatabaseClient
) {
    return db.scanTarget.groupBy({
        by: ["isActive"],

        _count: {
            _all: true,
        },
    });
}

// ==========================================
// SCAN STATUS STATISTICS
// ==========================================

export function groupDashboardScansByStatus(
    db: DashboardDatabaseClient
) {
    return db.scanJob.groupBy({
        by: ["status"],

        _count: {
            _all: true,
        },
    });
}

// ==========================================
// SUPPORTED TARGETS WITH VALID COMPLETED SCAN
// ==========================================

export function findActiveTargetsWithLatestCompletedScan(
    db: DashboardDatabaseClient
) {
    return db.scanTarget.findMany({
        where: supportedActiveTargetWhere,

        select: {
            id: true,

            scanJobs: {
                where: {
                    status: "COMPLETED",

                    executions: {
                        some: {
                            status: "COMPLETED",
                        },

                        every: {
                            status: "COMPLETED",
                        },
                    },
                },

                orderBy: [
                    { requestedAt: "desc" },
                    { id: "desc" },
                ],

                take: 1,

                select: {
                    id: true,
                    requestedAt: true,
                    finishedAt: true,
                },
            },
        },
    });
}

// ==========================================
// SUPPORTED TARGETS WITH LATEST SCAN
// ==========================================

export function findActiveTargetsWithLatestScan(
    db: DashboardDatabaseClient
) {
    return db.scanTarget.findMany({
        where: supportedActiveTargetWhere,

        select: {
            id: true,

            scanJobs: {
                orderBy: [
                    { requestedAt: "desc" },
                    { id: "desc" },
                ],

                take: 1,

                select: {
                    id: true,
                    status: true,
                    requestedAt: true,
                    finishedAt: true,
                },
            },
        },
    });
}

// ==========================================
// FINDINGS BY SEVERITY
// ==========================================

export function groupDashboardFindingsBySeverity(
    db: DashboardDatabaseClient,
    scanJobIds: string[]
) {
    return db.finding.groupBy({
        by: ["severity"],

        where: {
            scannerExecution: {
                scanJobId: {
                    in: scanJobIds,
                },

                status: "COMPLETED",
            },
        },

        _count: {
            _all: true,
        },
    });
}

// ==========================================
// LATEST SCANNER EXECUTIONS
// ==========================================

export function findLatestDashboardScannerExecutions(
    db: DashboardDatabaseClient
) {
    const scanners = dashboardScannerTypeSchema.options;

    return Promise.all(
        scanners.map(async (scanner) => {
            const latestExecution =
                await db.scannerExecution.findFirst({
                    where: {
                        scanner,
                    },

                    orderBy: [
                        { startedAt: "desc" },
                        { id: "desc" },
                    ],

                    select: {
                        id: true,
                        scanJobId: true,
                        status: true,
                        startedAt: true,
                        finishedAt: true,
                        exitCode: true,
                        errorMessage: true,

                        _count: {
                            select: {
                                findings: true,
                            },
                        },
                    },
                });

            return {
                scanner,
                latestExecution,
            };
        })
    );
}

// ==========================================
// RECENT SCAN ACTIVITY
// ==========================================

export function findDashboardRecentScans(
    db: DashboardDatabaseClient
) {
    return db.scanJob.findMany({
        orderBy: [
            { requestedAt: "desc" },
            { id: "desc" },
        ],

        take: 5,

        select: {
            id: true,
            status: true,
            requestedAt: true,
            startedAt: true,
            finishedAt: true,
            errorMessage: true,

            target: {
                select: {
                    id: true,
                    name: true,
                    type: true,
                    isActive: true,

                    project: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                },
            },

            executions: {
                select: {
                    _count: {
                        select: {
                            findings: true,
                        },
                    },
                },
            },
        },
    });
}