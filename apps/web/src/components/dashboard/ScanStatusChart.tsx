import type {
    DashboardScanStatus,
    DashboardScanStatusSummary,
} from "@repo/shared";

import DashboardPanel from "./DashboardPanel";

// ==========================================
// TYPES
// ==========================================

type ScanStatusChartProps = {
    scansByStatus: DashboardScanStatusSummary;
};

type ScanStatusConfig = {
    status: DashboardScanStatus;
    label: string;
    color: string;
};

// ==========================================
// SCAN STATUS CONFIGURATION
// ==========================================

const scanStatusConfig: ScanStatusConfig[] = [
    {
        status: "COMPLETED",
        label: "Completed",
        color: "#10b981",
    },
    {
        status: "PARTIAL",
        label: "Partial",
        color: "#f59e0b",
    },
    {
        status: "FAILED",
        label: "Failed",
        color: "#ef4444",
    },
    {
        status: "RUNNING",
        label: "Running",
        color: "#3b82f6",
    },
    {
        status: "QUEUED",
        label: "Queued",
        color: "#8b5cf6",
    },
    {
        status: "PENDING",
        label: "Pending",
        color: "#94a3b8",
    },
    {
        status: "CANCELLED",
        label: "Cancelled",
        color: "#475569",
    },
];

// ==========================================
// SCAN STATUS CHART
// ==========================================

export default function ScanStatusChart({
    scansByStatus,
}: ScanStatusChartProps) {
    const totalScans = Object.values(
        scansByStatus
    ).reduce(
        (total, count) => total + count,
        0
    );

    const chartData = scanStatusConfig.map((config) => {
        const count = scansByStatus[config.status];

        return {
            ...config,
            count,
            percentage:
                totalScans > 0
                    ? (count / totalScans) * 100
                    : 0,
        };
    });

    // ==========================================
    // GENERATE DONUT GRADIENT
    // ==========================================

    let currentPercentage = 0;

    const gradientSegments = chartData
        .filter((item) => item.count > 0)
        .map((item) => {
            const start = currentPercentage;

            currentPercentage += item.percentage;

            return `${item.color} ${start}% ${currentPercentage}%`;
        });

    const chartBackground =
        gradientSegments.length > 0
            ? `conic-gradient(${gradientSegments.join(", ")})`
            : "#f1f5f9";

    const completionRate =
        totalScans > 0
            ? (scansByStatus.COMPLETED / totalScans) * 100
            : 0;

    return (
        <DashboardPanel
            title="Scan Status Distribution"
            description="Status breakdown of all historical scan jobs."
            footer={
                <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-500">
                        Completed share
                    </span>

                    <span className="font-semibold tabular-nums text-emerald-600">
                        {totalScans > 0
                            ? `${completionRate.toFixed(1)}%`
                            : "N/A"}
                    </span>
                </div>
            }
        >
            <div className="flex flex-col gap-6">

                {/* DONUT CHART */}
                <div className="flex justify-center">
                    <div
                        aria-hidden="true"
                        className="
                            relative flex
                            h-44 w-44 shrink-0
                            items-center justify-center
                            rounded-full
                        "
                        style={{
                            background: chartBackground,
                        }}
                    >
                        <div className="
                            absolute inset-5
                            flex flex-col
                            items-center justify-center
                            rounded-full bg-white
                        ">
                            <span className="
                                text-3xl font-bold
                                tracking-tight tabular-nums
                                text-slate-900
                            ">
                                {totalScans.toLocaleString("en-US")}
                            </span>

                            <span className="mt-1 text-xs text-slate-500">
                                Total scans
                            </span>
                        </div>
                    </div>
                </div>

                {/* STATUS LEGEND */}
                <div className="space-y-3">
                    {chartData.map((item) => (
                        <div
                            key={item.status}
                            className="flex items-center justify-between gap-3"
                        >
                            <div className="flex items-center gap-2">
                                <span
                                    aria-hidden="true"
                                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                                    style={{
                                        backgroundColor: item.color,
                                    }}
                                />

                                <span className="text-sm text-slate-600">
                                    {item.label}
                                </span>
                            </div>

                            <div className="flex items-center gap-3">
                                <span className="text-sm font-semibold tabular-nums text-slate-900">
                                    {item.count.toLocaleString("en-US")}
                                </span>

                                <span className="w-14 text-right text-xs tabular-nums text-slate-500">
                                    {item.percentage.toFixed(1)}%
                                </span>
                            </div>
                        </div>
                    ))}
                </div>

            </div>
        </DashboardPanel>
    );
}