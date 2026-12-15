import type {
    DashboardOverview,
} from "@repo/shared";

import type { ReactNode } from "react";

import DashboardStatCard from "./DashboardStatCard";

// ==========================================
// TYPES
// ==========================================

type DashboardSummaryProps = Pick<
    DashboardOverview,
    | "summary"
    | "findingsBySeverity"
    | "scansByStatus"
    | "targetCoverage"
>;

type DashboardIconName =
    | "projects"
    | "targets"
    | "scans"
    | "findings"
    | "critical"
    | "coverage";

// ==========================================
// DASHBOARD ICONS
// ==========================================

function DashboardIcon({
    name,
}: {
    name: DashboardIconName;
}) {
    const paths: Record<DashboardIconName, ReactNode> = {
        projects: (
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        ),

        targets: (
            <>
                <circle cx="12" cy="12" r="8" />
                <circle cx="12" cy="12" r="3" />
                <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
            </>
        ),

        scans: (
            <>
                <path d="M4 7V4h3M17 4h3v3M20 17v3h-3M7 20H4v-3" />
                <path d="M4 12h16" />
            </>
        ),

        findings: (
            <>
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                <path d="M12 8v4M12 16h.01" />
            </>
        ),

        critical: (
            <>
                <path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z" />
                <path d="M12 9v4M12 17h.01" />
            </>
        ),

        coverage: (
            <>
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                <path d="m9 12 2 2 4-4" />
            </>
        ),
    };

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            {paths[name]}
        </svg>
    );
}

// ==========================================
// COVERAGE UTILITIES
// ==========================================

function calculateCoverage(
    coveredTargets: number,
    totalTargets: number
): number | null {
    if (totalTargets === 0) {
        return null;
    }

    return (coveredTargets / totalTargets) * 100;
}

function formatPercentage(
    percentage: number | null
): string {
    if (percentage === null) {
        return "N/A";
    }

    return `${percentage
        .toFixed(1)
        .replace(/\.0$/, "")}%`;
}

// ==========================================
// COVERAGE BAR
// ==========================================

function CoverageBar({
    percentage,
    label,
    tone = "teal",
}: {
    percentage: number | null;
    label: string;
    tone?: "teal" | "slate";
}) {
    if (percentage === null) {
        return (
            <div
                aria-hidden="true"
                className="h-2 rounded-full bg-slate-100"
            />
        );
    }

    const boundedPercentage = Math.max(
        0,
        Math.min(100, percentage)
    );

    return (
        <div
            role="meter"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={boundedPercentage}
            className="
                h-2 overflow-hidden
                rounded-full bg-slate-100
            "
        >
            <div
                className={`
                    h-full rounded-full
                    transition-all
                    ${tone === "teal"
                        ? "bg-teal-500"
                        : "bg-slate-500"
                    }
                `}
                style={{
                    width: `${boundedPercentage}%`,
                }}
            />
        </div>
    );
}

// ==========================================
// DASHBOARD SUMMARY
// ==========================================

export default function DashboardSummary({
    summary,
    findingsBySeverity,
    scansByStatus,
    targetCoverage,
}: DashboardSummaryProps) {

    // ==========================================
    // COVERAGE CALCULATIONS
    // ==========================================

    const supportedCoveragePercentage =
        calculateCoverage(
            targetCoverage.targetsWithCompletedScan,
            targetCoverage.supportedActiveTargets
        );

    const overallCoveragePercentage =
        calculateCoverage(
            targetCoverage.targetsWithCompletedScan,
            targetCoverage.activeTargets
        );

    const hasLatestScanIssues =
        targetCoverage.targetsWithLatestFailedScan > 0 ||
        targetCoverage.targetsWithLatestPartialScan > 0;

    const hasCoverageIssues =
        hasLatestScanIssues ||
        targetCoverage.targetsWithoutCompletedScan > 0 ||
        targetCoverage.unsupportedActiveTargets > 0;

    // ==========================================
    // RENDER
    // ==========================================

    return (
        <section
            aria-label="Dashboard summary"
            className="space-y-4"
        >
            {/* SUMMARY CARDS */}
            <div className="
                grid grid-cols-1 gap-4
                sm:grid-cols-2
                xl:grid-cols-3
            ">
                <DashboardStatCard
                    title="Total Projects"
                    value={summary.totalProjects}
                    description="Registered security projects"
                    tone="blue"
                    icon={<DashboardIcon name="projects" />}
                />

                <DashboardStatCard
                    title="Scan Targets"
                    value={summary.totalTargets}
                    description={`${summary.activeTargets} active · ${summary.inactiveTargets} inactive`}
                    tone="indigo"
                    icon={<DashboardIcon name="targets" />}
                />

                <DashboardStatCard
                    title="Total Scans"
                    value={summary.totalScans}
                    description={`${scansByStatus.COMPLETED} completed · ${scansByStatus.PARTIAL} partial · ${scansByStatus.FAILED} failed`}
                    tone="emerald"
                    icon={<DashboardIcon name="scans" />}
                />

                <DashboardStatCard
                    title="Total Findings"
                    value={summary.totalFindings}
                    description={
                        targetCoverage.targetsWithCompletedScan > 0
                            ? `${findingsBySeverity.HIGH} high severity findings · Latest valid completed scans`
                            : "No valid completed scan results available"
                    }
                    tone="amber"
                    icon={<DashboardIcon name="findings" />}
                />

                <DashboardStatCard
                    title="Critical Findings"
                    value={summary.criticalFindings}
                    description={
                        targetCoverage.targetsWithCompletedScan === 0
                            ? "No valid completed scan results available"
                            : summary.criticalFindings > 0
                                ? "Critical findings require investigation"
                                : "No recorded critical findings"
                    }
                    tone="red"
                    icon={<DashboardIcon name="critical" />}
                />

                {/* SCAN COVERAGE */}
                <DashboardStatCard
                    title="Supported Scan Coverage"
                    value={formatPercentage(
                        supportedCoveragePercentage
                    )}
                    description="Coverage based on valid completed scanner executions."
                    tone="teal"
                    icon={<DashboardIcon name="coverage" />}
                >
                    <div className="space-y-3">

                        {/* SUPPORTED COVERAGE */}
                        <div className="space-y-2">
                            <CoverageBar
                                percentage={
                                    supportedCoveragePercentage
                                }
                                label="Supported scan coverage"
                            />

                            <p className="text-xs text-slate-500">
                                {targetCoverage.supportedActiveTargets > 0
                                    ? `${targetCoverage.targetsWithCompletedScan} of ${targetCoverage.supportedActiveTargets} supported targets covered`
                                    : "No supported active targets"}
                            </p>
                        </div>

                        {/* OVERALL COVERAGE */}
                        <div className="
                            space-y-2
                            border-t border-slate-100
                            pt-3
                        ">
                            <div className="
                                flex items-center
                                justify-between gap-2
                            ">
                                <span className="
                                    text-xs font-medium
                                    text-slate-500
                                ">
                                    Overall active coverage
                                </span>

                                <span className="
                                    text-sm font-semibold
                                    tabular-nums text-slate-700
                                ">
                                    {formatPercentage(
                                        overallCoveragePercentage
                                    )}
                                </span>
                            </div>

                            <CoverageBar
                                percentage={
                                    overallCoveragePercentage
                                }
                                label="Overall active target coverage"
                                tone="slate"
                            />

                            <p className="text-xs text-slate-500">
                                {targetCoverage.activeTargets > 0
                                    ? `${targetCoverage.targetsWithCompletedScan} of ${targetCoverage.activeTargets} active targets covered`
                                    : "No active scan targets"}
                            </p>
                        </div>
                    </div>
                </DashboardStatCard>
            </div>

            {/* COVERAGE WARNING */}
            {hasCoverageIssues && (
                <div className="
                    flex items-start gap-3
                    rounded-xl
                    border border-amber-200
                    bg-amber-50
                    p-4
                    text-amber-800
                ">
                    <div className="shrink-0 text-amber-600">
                        <DashboardIcon name="critical" />
                    </div>

                    <div className="min-w-0">
                        <h3 className="text-sm font-semibold">
                            Scan coverage requires attention
                        </h3>

                        <div className="mt-1 space-y-1 text-sm">

                            {/* FAILED LATEST SCANS */}
                            {targetCoverage.targetsWithLatestFailedScan > 0 && (
                                <p>
                                    Failed latest scans:{" "}
                                    {targetCoverage.targetsWithLatestFailedScan}
                                </p>
                            )}

                            {/* PARTIAL LATEST SCANS */}
                            {targetCoverage.targetsWithLatestPartialScan > 0 && (
                                <p>
                                    Partial latest scans:{" "}
                                    {targetCoverage.targetsWithLatestPartialScan}
                                </p>
                            )}

                            {/* TARGETS WITHOUT COVERAGE */}
                            {targetCoverage.targetsWithoutCompletedScan > 0 && (
                                <p>
                                    Supported targets without valid completed scans:{" "}
                                    {targetCoverage.targetsWithoutCompletedScan}
                                </p>
                            )}

                            {/* UNSUPPORTED TARGETS */}
                            {targetCoverage.unsupportedActiveTargets > 0 && (
                                <p>
                                    Unsupported active targets:{" "}
                                    {targetCoverage.unsupportedActiveTargets}
                                </p>
                            )}

                            {/* SCAN RESULT RETENTION */}
                            {hasLatestScanIssues && (
                                <p className="text-xs text-amber-700">
                                    Previous valid completed scan
                                    results are retained when newer
                                    scan attempts fail or remain partial.
                                </p>
                            )}

                            {/* UNSUPPORTED TARGET EXPLANATION */}
                            {targetCoverage.unsupportedActiveTargets > 0 && (
                                <p className="text-xs text-amber-700">
                                    Unsupported targets are excluded
                                    from supported scan coverage.
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}