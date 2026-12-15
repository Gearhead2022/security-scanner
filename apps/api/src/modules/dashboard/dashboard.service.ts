import {
    dashboardOverviewSchema,
    type DashboardOverview,
    type DashboardSeveritySummary,
    type DashboardScanStatusSummary,
    type DashboardTargetCoverage,
} from "@repo/shared";

import { Prisma } from "@repo/database";

import { prisma } from "../../config/database.js";

import {
    countDashboardProjects,
    groupDashboardTargetsByActivity,
    groupDashboardScansByStatus,
    findActiveTargetsWithLatestCompletedScan,
    findActiveTargetsWithLatestScan,
    groupDashboardFindingsBySeverity,
    findLatestDashboardScannerExecutions,
    findDashboardRecentScans,
} from "./dashboard.repository.js";

// ==========================================
// DATE SERIALIZATION
// ==========================================

function serializeDate(date: Date | null): string | null {
    return date?.toISOString() ?? null;
}

// ==========================================
// RETRIEVE CONSISTENT DASHBOARD DATA
// ==========================================

async function getDashboardSnapshot() {
    return prisma.$transaction(
        async (tx) => {

            // ==========================================
            // RETRIEVE DASHBOARD STATISTICS
            // ==========================================

            const [
                totalProjects,
                targetActivityGroups,
                scanStatusGroups,
                activeTargetsWithCompletedScans,
                activeTargetsWithLatestScans,
                scannerExecutions,
                recentScanJobs,
            ] = await Promise.all([
                countDashboardProjects(tx),
                groupDashboardTargetsByActivity(tx),
                groupDashboardScansByStatus(tx),
                findActiveTargetsWithLatestCompletedScan(tx),
                findActiveTargetsWithLatestScan(tx),
                findLatestDashboardScannerExecutions(tx),
                findDashboardRecentScans(tx),
            ]);

            // ==========================================
            // LATEST COMPLETED SCAN IDS
            // ==========================================

            const completedScanIds =
                activeTargetsWithCompletedScans.flatMap(
                    (target) =>
                        target.scanJobs.map((scan) => scan.id)
                );

            // ==========================================
            // FINDINGS BY SEVERITY
            // ==========================================

            const severityGroups =
                completedScanIds.length > 0
                    ? await groupDashboardFindingsBySeverity(
                        tx,
                        completedScanIds
                    )
                    : [];

            // ==========================================
            // RETURN CONSISTENT SNAPSHOT
            // ==========================================

            return {
                totalProjects,
                targetActivityGroups,
                scanStatusGroups,
                activeTargetsWithCompletedScans,
                activeTargetsWithLatestScans,
                scannerExecutions,
                recentScanJobs,
                severityGroups,
            };
        },
        {
            isolationLevel:
                Prisma.TransactionIsolationLevel.RepeatableRead,
        }
    );
}

// ==========================================
// DASHBOARD OVERVIEW
// ==========================================

export async function getDashboardOverviewService(): Promise<DashboardOverview> {

    // ==========================================
    // 1. RETRIEVE CONSISTENT DASHBOARD DATA
    // ==========================================

    const {
        totalProjects,
        targetActivityGroups,
        scanStatusGroups,
        activeTargetsWithCompletedScans,
        activeTargetsWithLatestScans,
        scannerExecutions,
        recentScanJobs,
        severityGroups,
    } = await getDashboardSnapshot();

    // ==========================================
    // 2. TARGET STATISTICS
    // ==========================================

    const activeTargets =
        targetActivityGroups.find(
            (group) => group.isActive
        )?._count._all ?? 0;

    const inactiveTargets =
        targetActivityGroups.find(
            (group) => !group.isActive
        )?._count._all ?? 0;

    const totalTargets =
        activeTargets + inactiveTargets;

    // ==========================================
    // 3. SCAN STATUS SUMMARY
    // ==========================================

    const scansByStatus: DashboardScanStatusSummary = {
        PENDING: 0,
        QUEUED: 0,
        RUNNING: 0,
        COMPLETED: 0,
        PARTIAL: 0,
        FAILED: 0,
        CANCELLED: 0,
    };

    for (const group of scanStatusGroups) {
        scansByStatus[group.status] =
            group._count._all;
    }

    const totalScans = Object.values(
        scansByStatus
    ).reduce(
        (total, count) => total + count,
        0
    );

    // ==========================================
    // 4. FINDINGS BY SEVERITY
    // ==========================================

    const findingsBySeverity: DashboardSeveritySummary = {
        CRITICAL: 0,
        HIGH: 0,
        MEDIUM: 0,
        LOW: 0,
        INFO: 0,
        UNKNOWN: 0,
    };

    for (const group of severityGroups) {
        findingsBySeverity[group.severity] =
            group._count._all;
    }

    const totalFindings = Object.values(
        findingsBySeverity
    ).reduce(
        (total, count) => total + count,
        0
    );

    const criticalFindings =
        findingsBySeverity.CRITICAL;

    // ==========================================
    // 5. TARGET SCAN COVERAGE
    // ==========================================

    const supportedActiveTargets =
        activeTargetsWithCompletedScans.length;

    const unsupportedActiveTargets =
        activeTargets - supportedActiveTargets;

    const targetsWithCompletedScan =
        activeTargetsWithCompletedScans.filter(
            (target) => target.scanJobs.length > 0
        ).length;

    const targetsWithoutCompletedScan =
        supportedActiveTargets - targetsWithCompletedScan;

    const targetsWithLatestFailedScan =
        activeTargetsWithLatestScans.filter(
            (target) =>
                target.scanJobs[0]?.status === "FAILED"
        ).length;

    const targetsWithLatestPartialScan =
        activeTargetsWithLatestScans.filter(
            (target) =>
                target.scanJobs[0]?.status === "PARTIAL"
        ).length;

    const targetCoverage: DashboardTargetCoverage = {
        activeTargets,

        supportedActiveTargets,

        unsupportedActiveTargets,

        targetsWithCompletedScan,

        targetsWithoutCompletedScan,

        targetsWithLatestFailedScan,

        targetsWithLatestPartialScan,
    };

    // ==========================================
    // 6. SCANNER EXECUTION OVERVIEW
    // ==========================================

    const scanners: DashboardOverview["scanners"] =
        scannerExecutions.map(
            ({ scanner, latestExecution }) => ({
                scanner,

                latestExecution: latestExecution
                    ? {
                        id: latestExecution.id,

                        scanJobId:
                            latestExecution.scanJobId,

                        status:
                            latestExecution.status,

                        startedAt: serializeDate(
                            latestExecution.startedAt
                        ),

                        finishedAt: serializeDate(
                            latestExecution.finishedAt
                        ),

                        exitCode:
                            latestExecution.exitCode,

                        errorMessage:
                            latestExecution.errorMessage,

                        findingCount:
                            latestExecution._count.findings,
                    }
                    : null,
            })
        );

    // ==========================================
    // 7. RECENT SCAN ACTIVITY
    // ==========================================

    const recentScans: DashboardOverview["recentScans"] =
        recentScanJobs.map((scan) => ({
            id: scan.id,

            status: scan.status,

            requestedAt:
                scan.requestedAt.toISOString(),

            startedAt:
                serializeDate(scan.startedAt),

            finishedAt:
                serializeDate(scan.finishedAt),

            errorMessage:
                scan.errorMessage,

            findingCount: scan.executions.reduce(
                (total, execution) =>
                    total + execution._count.findings,
                0
            ),

            target: scan.target,
        }));

    // ==========================================
    // 8. BUILD DASHBOARD RESPONSE
    // ==========================================

    const overview: DashboardOverview = {
        summary: {
            totalProjects,
            totalTargets,
            activeTargets,
            inactiveTargets,
            totalScans,
            totalFindings,
            criticalFindings,
        },

        findingsBySeverity,

        scansByStatus,

        targetCoverage,

        scanners,

        recentScans,

        generatedAt: new Date().toISOString(),
    };

    // ==========================================
    // 9. VALIDATE RESPONSE CONTRACT
    // ==========================================

    return dashboardOverviewSchema.parse(overview);
}