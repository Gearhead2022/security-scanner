"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useTransition,
} from "react";

import { useRouter } from "next/navigation";

// ==========================================
// CONFIGURATION
// ==========================================

const DEFAULT_REFRESH_INTERVAL = 30_000;

const ACTIVE_SCAN_REFRESH_INTERVAL = 5_000;

// ==========================================
// TYPES
// ==========================================

type DashboardRefreshProps = {
    hasActiveScans: boolean;
};

// ==========================================
// DASHBOARD REFRESH
// ==========================================

export default function DashboardRefresh({
    hasActiveScans,
}: DashboardRefreshProps) {
    const router = useRouter();

    const [isPending, startTransition] = useTransition();

    const isRefreshingRef = useRef(false);

    const refreshInterval = hasActiveScans
        ? ACTIVE_SCAN_REFRESH_INTERVAL
        : DEFAULT_REFRESH_INTERVAL;

    // ==========================================
    // SYNCHRONIZE REFRESH STATE
    // ==========================================

    useEffect(() => {
        isRefreshingRef.current = isPending;
    }, [isPending]);

    // ==========================================
    // REFRESH DASHBOARD
    // ==========================================

    const refreshDashboard = useCallback(() => {
        if (isRefreshingRef.current) {
            return;
        }

        isRefreshingRef.current = true;

        startTransition(() => {
            router.refresh();
        });
    }, [router, startTransition]);

    // ==========================================
    // AUTOMATIC REFRESH
    // ==========================================

    useEffect(() => {
        function handleAutoRefresh() {
            if (document.visibilityState !== "visible") {
                return;
            }

            refreshDashboard();
        }

        function handleVisibilityChange() {
            if (document.visibilityState === "visible") {
                refreshDashboard();
            }
        }

        const intervalId = window.setInterval(
            handleAutoRefresh,
            refreshInterval
        );

        document.addEventListener(
            "visibilitychange",
            handleVisibilityChange
        );

        return () => {
            window.clearInterval(intervalId);

            document.removeEventListener(
                "visibilitychange",
                handleVisibilityChange
            );
        };
    }, [refreshDashboard, refreshInterval]);

    // ==========================================
    // RENDER
    // ==========================================

    return (
        <div className="flex flex-wrap items-center gap-3">

            {/* AUTO REFRESH INDICATOR */}
            <div
                className="
                    hidden items-center gap-1.5
                    text-xs text-slate-500
                    sm:inline-flex
                "
                title={`Automatically refreshes every ${refreshInterval / 1000
                    } seconds while the page is visible.`}
            >
                <span
                    aria-hidden="true"
                    className={`
                        h-2 w-2 rounded-full
                        ${hasActiveScans
                            ? "bg-blue-500 motion-safe:animate-pulse"
                            : "bg-emerald-500"}
                    `}
                />

                {hasActiveScans
                    ? "Scan in progress"
                    : "Auto-refresh"}
            </div>

            {/* MANUAL REFRESH BUTTON */}
            <button
                type="button"
                onClick={refreshDashboard}
                disabled={isPending}
                aria-busy={isPending}
                className="
                    inline-flex items-center
                    justify-center gap-2
                    whitespace-nowrap rounded-lg
                    border border-slate-200
                    bg-white px-4 py-2.5
                    text-sm font-medium text-slate-600
                    transition-colors
                    hover:border-slate-300
                    hover:bg-slate-50
                    hover:text-slate-900
                    disabled:cursor-not-allowed
                    disabled:opacity-60
                    focus-visible:outline-2
                    focus-visible:outline-offset-2
                    focus-visible:outline-blue-600
                "
            >
                <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className={
                        isPending
                            ? "motion-safe:animate-spin"
                            : ""
                    }
                >
                    <path d="M20 7v5h-5" />
                    <path d="M4 17v-5h5" />
                    <path d="M6 8a7 7 0 0 1 12-2l2 6" />
                    <path d="M18 16a7 7 0 0 1-12 2l-2-6" />
                </svg>

                {isPending
                    ? "Refreshing..."
                    : "Refresh"}
            </button>
        </div>
    );
}