import { apiGet } from "./client";

export interface ScanJob {
    id: string;
    targetId: string;
    status:
    | "PENDING"
    | "QUEUED"
    | "RUNNING"
    | "COMPLETED"
    | "PARTIAL"
    | "FAILED"
    | "CANCELLED";
    requestedAt: string;
    startedAt: string | null;
    finishedAt: string | null;
    errorMessage: string | null;
}

interface ApiResponse<T> {
    success: boolean;
    data: T;
}

export async function getScanJobs() {
    const response = await apiGet<ApiResponse<ScanJob[]>>(
        "/scan-jobs"
    );

    return response.data;
}

export interface ScannerExecution {
    id: string;
    scanJobId: string;
    scanner: string;
    status: string;
    startedAt: string | null;
    finishedAt: string | null;
    exitCode: number | null;
    errorMessage: string | null;
}

export interface Finding {
    id: string;
    scannerExecutionId: string;

    scannerExecution: {
        scanner: string;
    };

    severity: string;
    title: string;
    description: string | null;
    ruleId: string | null;
    filePath: string | null;
    lineNumber: number | null;
    remediation: string | null;

    metadata: unknown;
}

export interface FindingsResponse {
    success: boolean;
    data: Finding[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export async function getScanJob(id: string) {
    const response = await apiGet<ApiResponse<ScanJob>>(
        `/scan-jobs/${encodeURIComponent(id)}`
    );

    return response.data;
}

export async function getScanExecutions(id: string) {
    const response = await apiGet<
        ApiResponse<ScannerExecution[]>
    >(`/scan-jobs/${encodeURIComponent(id)}/executions`);

    return response.data;
}

export interface FindingsFilters {
    page?: number;
    limit?: number;

    severity?:
    | "CRITICAL"
    | "HIGH"
    | "MEDIUM"
    | "LOW"
    | "INFO"
    | "UNKNOWN";

    scanner?: string;
}

export async function getScanFindings(
    id: string,
    filters: FindingsFilters = {}
) {
    const params = new URLSearchParams({
        page: String(filters.page ?? 1),
        limit: String(filters.limit ?? 20),
    });

    if (filters.severity) {
        params.set("severity", filters.severity);
    }

    if (filters.scanner) {
        params.set("scanner", filters.scanner);
    }

    return apiGet<FindingsResponse>(
        `/scan-jobs/${encodeURIComponent(id)}/findings?${params.toString()}`
    );
}