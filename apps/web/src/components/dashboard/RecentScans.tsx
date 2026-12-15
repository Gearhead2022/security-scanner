import Link from "next/link";

import type { DashboardOverview } from "@repo/shared";

import DashboardPanel from "./DashboardPanel";
import ScanStatusBadge from "./ScanStatusBadge";

import TargetTypeBadge from "@/components/scan-targets/TargetTypeBadge";

import {
    formatScanDate,
    formatScanDuration,
} from "@/lib/utils/scan-format";

// ==========================================
// TYPES
// ==========================================

type RecentScansProps = Pick<
    DashboardOverview,
    "recentScans"
>;

// ==========================================
// RECENT SCAN ACTIVITY
// ==========================================

export default function RecentScans({
    recentScans,
}: RecentScansProps) {
    return (
        <DashboardPanel
            title="Recent Scan Activity"
            description="Latest scan jobs across all registered targets."
            action={
                <Link
                    href="/scans"
                    className="
                        inline-flex items-center gap-1.5
                        whitespace-nowrap
                        text-xs font-medium text-blue-600
                        hover:text-blue-700 hover:underline
                    "
                >
                    View all scans

                    <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <path d="M5 12h14m-7-7 7 7-7 7" />
                    </svg>
                </Link>
            }
            footer={
                <p className="text-xs text-slate-500">
                    {recentScans.length > 0
                        ? `Showing the ${recentScans.length} most recent scan jobs.`
                        : "No scan history available."}
                </p>
            }
        >
            {recentScans.length > 0 ? (
                <div className="overflow-x-auto">
                    <table className="
                        w-full min-w-[900px]
                        text-left text-sm
                    ">
                        {/* TABLE HEADER */}
                        <thead className="
                            border-b border-slate-200
                            bg-slate-50
                        ">
                            <tr>
                                <th
                                    scope="col"
                                    className="
                                        px-4 py-3 text-xs
                                        font-semibold uppercase
                                        tracking-wide text-slate-500
                                    "
                                >
                                    Target / Project
                                </th>

                                <th
                                    scope="col"
                                    className="
                                        px-4 py-3 text-xs
                                        font-semibold uppercase
                                        tracking-wide text-slate-500
                                    "
                                >
                                    Status
                                </th>

                                <th
                                    scope="col"
                                    className="
                                        px-4 py-3 text-right
                                        text-xs font-semibold
                                        uppercase tracking-wide
                                        text-slate-500
                                    "
                                >
                                    Findings
                                </th>

                                <th
                                    scope="col"
                                    className="
                                        px-4 py-3 text-xs
                                        font-semibold uppercase
                                        tracking-wide text-slate-500
                                    "
                                >
                                    Requested
                                </th>

                                <th
                                    scope="col"
                                    className="
                                        px-4 py-3 text-xs
                                        font-semibold uppercase
                                        tracking-wide text-slate-500
                                    "
                                >
                                    Duration
                                </th>

                                <th
                                    scope="col"
                                    className="
                                        px-4 py-3 text-right
                                        text-xs font-semibold
                                        uppercase tracking-wide
                                        text-slate-500
                                    "
                                >
                                    Action
                                </th>
                            </tr>
                        </thead>

                        {/* TABLE BODY */}
                        <tbody className="divide-y divide-slate-100">
                            {recentScans.map((scan) => (
                                <tr
                                    key={scan.id}
                                    className="
                                        transition-colors
                                        hover:bg-slate-50/70
                                    "
                                >
                                    {/* TARGET / PROJECT */}
                                    <td className="px-4 py-4">
                                        <div className="min-w-[180px] space-y-1.5">
                                            <p className="font-medium text-slate-900">
                                                {scan.target.name}
                                            </p>

                                            <p className="text-xs text-slate-500">
                                                {scan.target.project.name}
                                            </p>

                                            <div className="flex flex-wrap items-center gap-2">
                                                <TargetTypeBadge
                                                    type={scan.target.type}
                                                />

                                                {!scan.target.isActive && (
                                                    <span className="
                                                        rounded-full
                                                        bg-slate-100
                                                        px-2 py-0.5
                                                        text-xs text-slate-500
                                                    ">
                                                        Inactive
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </td>

                                    {/* STATUS */}
                                    <td className="px-4 py-4">
                                        <ScanStatusBadge
                                            status={scan.status}
                                        />
                                    </td>

                                    {/* FINDINGS */}
                                    <td className="
                                        px-4 py-4 text-right
                                        font-semibold tabular-nums
                                        text-slate-900
                                    ">
                                        {scan.findingCount.toLocaleString(
                                            "en-US"
                                        )}
                                    </td>

                                    {/* REQUESTED DATE */}
                                    <td className="
                                        whitespace-nowrap
                                        px-4 py-4 text-xs
                                        text-slate-600
                                    ">
                                        {formatScanDate(
                                            scan.requestedAt
                                        )}
                                    </td>

                                    {/* DURATION */}
                                    <td className="
                                        whitespace-nowrap
                                        px-4 py-4 text-xs
                                        font-medium tabular-nums
                                        text-slate-600
                                    ">
                                        {formatScanDuration(
                                            scan.startedAt,
                                            scan.finishedAt
                                        )}
                                    </td>

                                    {/* ACTION */}
                                    <td className="px-4 py-4 text-right">
                                        <Link
                                            href={`/scans/${scan.id}`}
                                            className="
                                                inline-flex items-center
                                                gap-1 whitespace-nowrap
                                                rounded-lg border
                                                border-slate-200
                                                bg-white px-3 py-1.5
                                                text-xs font-medium
                                                text-slate-600
                                                transition-colors
                                                hover:border-blue-200
                                                hover:bg-blue-50
                                                hover:text-blue-600
                                            "
                                        >
                                            Details

                                            <svg
                                                width="14"
                                                height="14"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                aria-hidden="true"
                                            >
                                                <path d="M9 18l6-6-6-6" />
                                            </svg>
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                /* EMPTY STATE */
                <div className="
                    flex flex-col items-center
                    justify-center rounded-lg
                    border border-dashed
                    border-slate-200
                    px-4 py-12 text-center
                ">
                    <div className="
                        flex h-12 w-12 items-center
                        justify-center rounded-xl
                        bg-slate-100 text-slate-400
                    ">
                        <svg
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                        </svg>
                    </div>

                    <h3 className="
                        mt-4 text-sm font-semibold
                        text-slate-900
                    ">
                        No recent scans
                    </h3>

                    <p className="
                        mt-1 max-w-sm text-xs
                        leading-relaxed text-slate-500
                    ">
                        Scan activity will appear here after
                        you request your first security scan.
                    </p>

                    <Link
                        href="/scans"
                        className="
                            mt-4 rounded-lg bg-blue-600
                            px-4 py-2 text-xs
                            font-medium text-white
                            hover:bg-blue-700
                        "
                    >
                        Run a scan
                    </Link>
                </div>
            )}
        </DashboardPanel>
    );
}