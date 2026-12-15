import {
    dashboardFindingSeveritySchema,
    type DashboardFindingSeverity,
    type DashboardSeveritySummary,
} from "@repo/shared";

import DashboardPanel from "./DashboardPanel";

// ==========================================
// TYPES
// ==========================================

type FindingsSeverityChartProps = {
    findingsBySeverity: DashboardSeveritySummary;
};

type SeverityConfig = {
    label: string;
    barClass: string;
    dotClass: string;
};

// ==========================================
// SEVERITY CONFIGURATION
// ==========================================

const severityConfig: Record<
    DashboardFindingSeverity,
    SeverityConfig
> = {
    CRITICAL: {
        label: "Critical",
        barClass: "bg-red-800",
        dotClass: "bg-red-800",
    },

    HIGH: {
        label: "High",
        barClass: "bg-red-500",
        dotClass: "bg-red-500",
    },

    MEDIUM: {
        label: "Medium",
        barClass: "bg-amber-500",
        dotClass: "bg-amber-500",
    },

    LOW: {
        label: "Low",
        barClass: "bg-blue-500",
        dotClass: "bg-blue-500",
    },

    INFO: {
        label: "Info",
        barClass: "bg-slate-400",
        dotClass: "bg-slate-400",
    },

    UNKNOWN: {
        label: "Unknown",
        barClass: "bg-slate-600",
        dotClass: "bg-slate-600",
    },
};

// ==========================================
// FINDINGS SEVERITY CHART
// ==========================================

export default function FindingsSeverityChart({
    findingsBySeverity,
}: FindingsSeverityChartProps) {
    const severities =
        dashboardFindingSeveritySchema.options;

    const totalFindings = Object.values(
        findingsBySeverity
    ).reduce(
        (total, count) => total + count,
        0
    );

    return (
        <DashboardPanel
            title="Findings by Severity"
            description="Latest valid completed scans across supported active targets."
            footer={
                <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500">
                        Total findings
                    </span>

                    <span className="font-semibold tabular-nums text-slate-900">
                        {totalFindings.toLocaleString("en-US")}
                    </span>
                </div>
            }
        >
            <div className="space-y-5">
                {severities.map((severity) => {
                    const config = severityConfig[severity];

                    const count =
                        findingsBySeverity[severity];

                    const percentage =
                        totalFindings > 0
                            ? (count / totalFindings) * 100
                            : 0;

                    return (
                        <div
                            key={severity}
                            className="space-y-2"
                        >
                            {/* SEVERITY LABEL */}
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <span
                                        aria-hidden="true"
                                        className={`
                                            h-2.5 w-2.5
                                            shrink-0 rounded-full
                                            ${config.dotClass}
                                        `}
                                    />

                                    <span className="text-sm font-medium text-slate-700">
                                        {config.label}
                                    </span>
                                </div>

                                <div className="flex items-center gap-3">
                                    <span className="text-sm font-semibold tabular-nums text-slate-900">
                                        {count.toLocaleString("en-US")}
                                    </span>

                                    <span className="w-14 text-right text-xs tabular-nums text-slate-500">
                                        {percentage.toFixed(1)}%
                                    </span>
                                </div>
                            </div>

                            {/* SEVERITY BAR */}
                            <div
                                role="meter"
                                aria-label={`${config.label} findings percentage`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={percentage}
                                className="
                                    h-2.5 overflow-hidden
                                    rounded-full bg-slate-100
                                "
                            >
                                <div
                                    className={`
                                        h-full rounded-full
                                        ${config.barClass}
                                    `}
                                    style={{
                                        width: `${percentage}%`,
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* EMPTY STATE */}
            {totalFindings === 0 && (
                <p className="
                    mt-5 rounded-lg bg-slate-50
                    p-3 text-center text-xs
                    leading-relaxed text-slate-500
                ">
                    No findings recorded in the eligible scan results.
                    This does not guarantee that all targets are
                    free from vulnerabilities.
                </p>
            )}
        </DashboardPanel>
    );
}