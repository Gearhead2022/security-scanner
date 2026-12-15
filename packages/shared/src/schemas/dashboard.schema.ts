import { z } from "zod";

import { targetTypeSchema } from "./scan-target.schema.js";

// ==========================================
// COMMON VALIDATION
// ==========================================

const countSchema = z.number().int().nonnegative();

const dateTimeSchema = z.iso.datetime();

const nullableDateTimeSchema = dateTimeSchema.nullable();

// ==========================================
// ENUM SCHEMAS
// ==========================================

export const dashboardScanStatusSchema = z.enum([
    "PENDING",
    "QUEUED",
    "RUNNING",
    "COMPLETED",
    "PARTIAL",
    "FAILED",
    "CANCELLED",
]);

export const dashboardScannerTypeSchema = z.enum([
    "CLAMAV",
    "SEMGREP",
    "TRIVY",
    "OSV_SCANNER",
    "GITLEAKS",
    "OWASP_ZAP",
]);

export const dashboardFindingSeveritySchema = z.enum([
    "CRITICAL",
    "HIGH",
    "MEDIUM",
    "LOW",
    "INFO",
    "UNKNOWN",
]);

// ==========================================
// DASHBOARD SUMMARY
// ==========================================

export const dashboardSummarySchema = z.object({
    totalProjects: countSchema,

    totalTargets: countSchema,
    activeTargets: countSchema,
    inactiveTargets: countSchema,

    totalScans: countSchema,

    totalFindings: countSchema,
    criticalFindings: countSchema,
});

// ==========================================
// FINDINGS BY SEVERITY
// ==========================================

export const dashboardSeveritySummarySchema = z.object({
    CRITICAL: countSchema,
    HIGH: countSchema,
    MEDIUM: countSchema,
    LOW: countSchema,
    INFO: countSchema,
    UNKNOWN: countSchema,
});

// ==========================================
// SCAN STATUS SUMMARY
// ==========================================

export const dashboardScanStatusSummarySchema = z.object({
    PENDING: countSchema,
    QUEUED: countSchema,
    RUNNING: countSchema,
    COMPLETED: countSchema,
    PARTIAL: countSchema,
    FAILED: countSchema,
    CANCELLED: countSchema,
});

// ==========================================
// TARGET SCAN COVERAGE
// ==========================================

export const dashboardTargetCoverageSchema = z.object({
    activeTargets: countSchema,

    supportedActiveTargets: countSchema,

    unsupportedActiveTargets: countSchema,

    targetsWithCompletedScan: countSchema,

    targetsWithoutCompletedScan: countSchema,

    targetsWithLatestFailedScan: countSchema,

    targetsWithLatestPartialScan: countSchema,
});

// ==========================================
// SCANNER OVERVIEW
// ==========================================

export const dashboardScannerOverviewSchema = z.object({
    scanner: dashboardScannerTypeSchema,

    latestExecution: z.object({
        id: z.uuid(),

        scanJobId: z.uuid(),

        status: dashboardScanStatusSchema,

        startedAt: nullableDateTimeSchema,

        finishedAt: nullableDateTimeSchema,

        exitCode: z.number().int().nullable(),

        errorMessage: z.string().nullable(),

        findingCount: countSchema,
    }).nullable(),
});

// ==========================================
// RECENT SCAN ACTIVITY
// ==========================================

export const dashboardRecentScanSchema = z.object({
    id: z.uuid(),

    status: dashboardScanStatusSchema,

    requestedAt: dateTimeSchema,

    startedAt: nullableDateTimeSchema,

    finishedAt: nullableDateTimeSchema,

    errorMessage: z.string().nullable(),

    findingCount: countSchema,

    target: z.object({
        id: z.uuid(),

        name: z.string(),

        type: targetTypeSchema,

        isActive: z.boolean(),

        project: z.object({
            id: z.uuid(),
            name: z.string(),
        }),
    }),
});

// ==========================================
// DASHBOARD OVERVIEW
// ==========================================

export const dashboardOverviewSchema = z.object({
    summary: dashboardSummarySchema,

    findingsBySeverity: dashboardSeveritySummarySchema,

    scansByStatus: dashboardScanStatusSummarySchema,

    targetCoverage: dashboardTargetCoverageSchema,

    scanners: z.array(dashboardScannerOverviewSchema),

    recentScans: z.array(dashboardRecentScanSchema),

    generatedAt: dateTimeSchema,
});

// ==========================================
// API RESPONSE
// ==========================================

export const dashboardOverviewResponseSchema = z.object({
    success: z.literal(true),

    data: dashboardOverviewSchema,
});

// ==========================================
// INFERRED TYPES
// ==========================================

export type DashboardScanStatus = z.infer<
    typeof dashboardScanStatusSchema
>;

export type DashboardScannerType = z.infer<
    typeof dashboardScannerTypeSchema
>;

export type DashboardFindingSeverity = z.infer<
    typeof dashboardFindingSeveritySchema
>;

export type DashboardSummary = z.infer<
    typeof dashboardSummarySchema
>;

export type DashboardSeveritySummary = z.infer<
    typeof dashboardSeveritySummarySchema
>;

export type DashboardScanStatusSummary = z.infer<
    typeof dashboardScanStatusSummarySchema
>;

export type DashboardTargetCoverage = z.infer<
    typeof dashboardTargetCoverageSchema
>;

export type DashboardScannerOverview = z.infer<
    typeof dashboardScannerOverviewSchema
>;

export type DashboardRecentScan = z.infer<
    typeof dashboardRecentScanSchema
>;

export type DashboardOverview = z.infer<
    typeof dashboardOverviewSchema
>;

export type DashboardOverviewResponse = z.infer<
    typeof dashboardOverviewResponseSchema
>;