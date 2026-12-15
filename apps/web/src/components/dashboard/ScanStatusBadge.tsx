import type { DashboardScanStatus } from "@repo/shared";

// ==========================================
// TYPES
// ==========================================

type ScanStatusBadgeProps = {
    status: DashboardScanStatus | null;
};

type StatusConfig = {
    label: string;
    badgeClass: string;
    dotClass: string;
};

// ==========================================
// STATUS CONFIGURATION
// ==========================================

const statusConfig: Record<
    DashboardScanStatus,
    StatusConfig
> = {
    PENDING: {
        label: "Pending",
        badgeClass: "bg-slate-100 text-slate-700",
        dotClass: "bg-slate-400",
    },

    QUEUED: {
        label: "Queued",
        badgeClass: "bg-violet-50 text-violet-700",
        dotClass: "bg-violet-500",
    },

    RUNNING: {
        label: "Running",
        badgeClass: "bg-blue-50 text-blue-700",
        dotClass: "bg-blue-500",
    },

    COMPLETED: {
        label: "Completed",
        badgeClass: "bg-emerald-50 text-emerald-700",
        dotClass: "bg-emerald-500",
    },

    PARTIAL: {
        label: "Partial",
        badgeClass: "bg-amber-50 text-amber-700",
        dotClass: "bg-amber-500",
    },

    FAILED: {
        label: "Failed",
        badgeClass: "bg-red-50 text-red-700",
        dotClass: "bg-red-500",
    },

    CANCELLED: {
        label: "Cancelled",
        badgeClass: "bg-slate-100 text-slate-600",
        dotClass: "bg-slate-500",
    },
};

const neverExecutedConfig: StatusConfig = {
    label: "Never executed",
    badgeClass: "bg-slate-100 text-slate-500",
    dotClass: "bg-slate-400",
};

// ==========================================
// STATUS BADGE
// ==========================================

export default function ScanStatusBadge({
    status,
}: ScanStatusBadgeProps) {
    const config = status
        ? statusConfig[status]
        : neverExecutedConfig;

    return (
        <span className={`
            inline-flex items-center gap-1.5
            whitespace-nowrap rounded-full
            px-2.5 py-1
            text-xs font-medium
            ${config.badgeClass}
        `}>
            <span
                aria-hidden="true"
                className={`
                    h-1.5 w-1.5 shrink-0
                    rounded-full
                    ${config.dotClass}
                `}
            />

            {config.label}
        </span>
    );
}