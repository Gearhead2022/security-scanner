
export type { HealthResponse } from "./types/health.js";

export { APP_NAME } from "./constants/app.js";

export {
    createProjectSchema,
    updateProjectSchema,
    projectIdSchema
} from "./schemas/project.schema.js";

export type {
    CreateProjectInput,
    UpdateProjectInput
} from "./schemas/project.schema.js";

export {
    targetTypeSchema,
    createScanTargetSchema,
    updateScanTargetSchema,
    scanTargetIdSchema,
} from "./schemas/scan-target.schema.js";

export type {
    CreateScanTargetInput,
    UpdateScanTargetInput,
    TargetType,
} from "./schemas/scan-target.schema.js";

export {
    createScanJobSchema,
    scanJobIdSchema,
} from "./schemas/scan-job.schema.js";

export type {
    CreateScanJobInput,
} from "./schemas/scan-job.schema.js";

// ==========================================
// DASHBOARD
// ==========================================

export {
    dashboardScanStatusSchema,
    dashboardScannerTypeSchema,
    dashboardFindingSeveritySchema,
    dashboardSummarySchema,
    dashboardSeveritySummarySchema,
    dashboardScanStatusSummarySchema,
    dashboardTargetCoverageSchema,
    dashboardScannerOverviewSchema,
    dashboardRecentScanSchema,
    dashboardOverviewSchema,
    dashboardOverviewResponseSchema,
} from "./schemas/dashboard.schema.js";

export type {
    DashboardScanStatus,
    DashboardScannerType,
    DashboardFindingSeverity,
    DashboardSummary,
    DashboardSeveritySummary,
    DashboardScanStatusSummary,
    DashboardTargetCoverage,
    DashboardScannerOverview,
    DashboardRecentScan,
    DashboardOverview,
    DashboardOverviewResponse,
} from "./schemas/dashboard.schema.js";

// ==========================================
// TARGET SUPPORT
// ==========================================

export {
    TARGET_SUPPORT,
    SUPPORTED_TARGET_TYPES,
    isSupportedTargetType,
} from "./constants/target-support.js";

export type {
    SupportedTargetType,
} from "./constants/target-support.js";

// ==========================================
// SAFE ERROR DIAGNOSTICS
// ==========================================

export {
    getSafeErrorDiagnostic,
} from "./utils/safe-error.js";

export type {
    SafeErrorCategory,
    SafeErrorCode,
    SafeErrorDiagnostic,
} from "./utils/safe-error.js";
