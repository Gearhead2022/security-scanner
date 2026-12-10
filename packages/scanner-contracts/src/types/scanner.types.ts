
export type ScannerName =
    | "CLAMAV"
    | "SEMGREP"
    | "TRIVY"
    | "OSV_SCANNER"
    | "GITLEAKS"
    | "OWASP_ZAP";

export type ScanTargetType =
    | "GIT_REPOSITORY"
    | "LOCAL_DIRECTORY"
    | "WEB_APPLICATION";

export type FindingSeverity =
    | "CRITICAL"
    | "HIGH"
    | "MEDIUM"
    | "LOW"
    | "INFO";

export interface ScannerTarget {
    id: string;
    type: ScanTargetType;
    location: string;
}

export interface ScannerContext {
    scanJobId: string;
    target: ScannerTarget;
    workspacePath?: string;
}

export interface NormalizedFinding {
    title: string;
    description?: string;
    severity: FindingSeverity;
    ruleId?: string;
    filePath?: string;
    line?: number;
    recommendation?: string;
    rawData?: unknown;
}

export interface ScannerResult {
    scanner: ScannerName;
    success: boolean;
    findings: NormalizedFinding[];
    startedAt: Date;
    finishedAt: Date;
    exitCode?: number;
    errorMessage?: string;
}
