import Skeleton from "@/components/ui/Skeleton";

import DashboardPanel from "./DashboardPanel";

// ==========================================
// SUMMARY CARD SKELETON
// ==========================================

function StatCardSkeleton() {
    return (
        <div className="
            min-w-0 rounded-xl
            border border-slate-200
            bg-white p-5 shadow-sm
        ">
            <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-4 w-28" />

                <Skeleton className="h-11 w-11 rounded-xl" />
            </div>

            <Skeleton className="mt-3 h-9 w-20" />

            <Skeleton className="mt-3 h-3 w-4/5" />
        </div>
    );
}

// ==========================================
// FINDINGS SEVERITY SKELETON
// ==========================================

function SeverityChartSkeleton() {
    return (
        <DashboardPanel
            title="Findings by Severity"
            description="Latest valid completed scans across supported active targets."
            footer={
                <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-4 w-8" />
                </div>
            }
        >
            <div className="space-y-5">
                {Array.from({ length: 6 }, (_, index) => (
                    <div
                        key={index}
                        className="space-y-2"
                    >
                        <div className="flex items-center justify-between">
                            <Skeleton className="h-5 w-20" />

                            <div className="flex gap-3">
                                <Skeleton className="h-5 w-8" />
                                <Skeleton className="h-5 w-12" />
                            </div>
                        </div>

                        <Skeleton className="h-2.5 w-full rounded-full" />
                    </div>
                ))}
            </div>
        </DashboardPanel>
    );
}

// ==========================================
// SCAN STATUS SKELETON
// ==========================================

function ScanStatusChartSkeleton() {
    return (
        <DashboardPanel
            title="Scan Status Distribution"
            description="Status breakdown of all historical scan jobs."
            footer={
                <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-4 w-12" />
                </div>
            }
        >
            <div className="flex flex-col gap-6">
                <div className="flex justify-center">
                    <div className="
                        relative flex h-44 w-44
                        items-center justify-center
                        rounded-full bg-slate-200
                        motion-safe:animate-pulse
                    ">
                        <div className="
                            absolute inset-5
                            flex flex-col items-center
                            justify-center gap-2
                            rounded-full bg-white
                        ">
                            <Skeleton className="h-8 w-12" />

                            <Skeleton className="h-3 w-16" />
                        </div>
                    </div>
                </div>

                <div className="space-y-3">
                    {Array.from({ length: 7 }, (_, index) => (
                        <div
                            key={index}
                            className="flex items-center justify-between"
                        >
                            <div className="flex items-center gap-2">
                                <Skeleton className="h-2.5 w-2.5 rounded-full" />

                                <Skeleton className="h-5 w-20" />
                            </div>

                            <div className="flex gap-3">
                                <Skeleton className="h-5 w-8" />

                                <Skeleton className="h-5 w-12" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </DashboardPanel>
    );
}

// ==========================================
// SCANNER CARD SKELETON
// ==========================================

function ScannerCardSkeleton() {
    return (
        <div className="
            min-w-0 rounded-xl
            border border-slate-200
            bg-white p-4
        ">
            <div className="flex items-center gap-3">
                <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />

                <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-28 max-w-full" />

                    <Skeleton className="h-3 w-4/5" />
                </div>
            </div>

            <Skeleton className="mt-4 h-6 w-24 rounded-full" />

            <div className="mt-4 grid grid-cols-2 gap-3">
                {Array.from({ length: 2 }, (_, index) => (
                    <div
                        key={index}
                        className="rounded-lg bg-slate-50 p-3"
                    >
                        <Skeleton className="h-3 w-12" />

                        <Skeleton className="mt-2 h-6 w-16 max-w-full" />
                    </div>
                ))}
            </div>

            <div className="mt-4 space-y-2">
                {Array.from({ length: 3 }, (_, index) => (
                    <div
                        key={index}
                        className="flex justify-between gap-3"
                    >
                        <Skeleton className="h-3 w-12" />

                        <Skeleton className="h-3 w-24" />
                    </div>
                ))}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="flex justify-between">
                    <Skeleton className="h-3 w-24" />

                    <Skeleton className="h-3 w-16" />
                </div>
            </div>
        </div>
    );
}

// ==========================================
// SCANNER OVERVIEW SKELETON
// ==========================================

function ScannerOverviewSkeleton() {
    return (
        <DashboardPanel
            title="Scanner Overview"
            description="Latest recorded execution of each security scanner."
            action={
                <Skeleton className="h-7 w-20" />
            }
        >
            <div className="
                grid min-w-0 grid-cols-1 gap-4
                md:grid-cols-2
                2xl:grid-cols-3
            ">
                {Array.from({ length: 6 }, (_, index) => (
                    <ScannerCardSkeleton key={index} />
                ))}
            </div>
        </DashboardPanel>
    );
}

// ==========================================
// RECENT SCANS SKELETON
// ==========================================

function RecentScansSkeleton() {
    return (
        <DashboardPanel
            title="Recent Scan Activity"
            description="Latest scan jobs across all registered targets."
            action={
                <Skeleton className="h-4 w-20" />
            }
        >
            <div className="overflow-x-auto">
                <div className="min-w-[900px]">
                    <div className="
                        grid grid-cols-6 gap-4
                        border-b border-slate-200
                        bg-slate-50 px-4 py-3
                    ">
                        {Array.from({ length: 6 }, (_, index) => (
                            <Skeleton
                                key={index}
                                className="h-3 w-20"
                            />
                        ))}
                    </div>

                    <div className="divide-y divide-slate-100">
                        {Array.from({ length: 5 }, (_, index) => (
                            <div
                                key={index}
                                className="
                                    grid grid-cols-6
                                    items-center gap-4
                                    px-4 py-4
                                "
                            >
                                <div className="space-y-2">
                                    <Skeleton className="h-4 w-full" />

                                    <Skeleton className="h-3 w-3/4" />

                                    <Skeleton className="h-5 w-24 rounded-full" />
                                </div>

                                <Skeleton className="h-6 w-24 rounded-full" />

                                <Skeleton className="h-4 w-8" />

                                <Skeleton className="h-4 w-full" />

                                <Skeleton className="h-4 w-16" />

                                <Skeleton className="h-8 w-20" />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </DashboardPanel>
    );
}

// ==========================================
// COMPLETE DASHBOARD SKELETON
// ==========================================

export default function DashboardSkeleton() {
    return (
        <main
            aria-busy="true"
            className="w-full min-w-0 p-4 sm:p-6 lg:p-8"
        >
            <p role="status" className="sr-only">
                Loading security dashboard...
            </p>

            <div className="w-full space-y-6">

                {/* PAGE HEADER */}
                <div className="
                    flex flex-col gap-4
                    sm:flex-row sm:items-center
                    sm:justify-between
                ">
                    <div className="min-w-0 space-y-2">
                        <Skeleton className="h-8 w-56 max-w-full" />

                        <Skeleton className="h-4 w-80 max-w-full" />

                        <Skeleton className="h-3 w-44" />
                    </div>

                    <Skeleton className="h-10 w-28" />
                </div>

                {/* SUMMARY CARDS */}
                <div className="
                    grid grid-cols-1 gap-4
                    sm:grid-cols-2
                    xl:grid-cols-3
                ">
                    {Array.from({ length: 6 }, (_, index) => (
                        <StatCardSkeleton key={index} />
                    ))}
                </div>

                {/* DASHBOARD CHARTS */}
                <div className="
                    grid min-w-0 grid-cols-1
                    gap-6 xl:grid-cols-2
                ">
                    <SeverityChartSkeleton />

                    <ScanStatusChartSkeleton />
                </div>

                {/* SCANNER OVERVIEW */}
                <ScannerOverviewSkeleton />

                {/* RECENT SCANS */}
                <RecentScansSkeleton />

            </div>
        </main>
    );
}