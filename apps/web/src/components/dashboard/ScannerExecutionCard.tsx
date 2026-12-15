import Link from "next/link";

import type { ReactNode } from "react";

import type {
    DashboardScannerOverview,
    DashboardScannerType,
} from "@repo/shared";

import {
    formatScanDate,
    formatScanDuration,
} from "@/lib/utils/scan-format";

import ScanStatusBadge from "./ScanStatusBadge";

// ==========================================
// TYPES
// ==========================================

type ScannerExecutionCardProps = {
    scanner: DashboardScannerOverview;
};

type ScannerConfig = {
    name: string;
    description: string;
    iconClass: string;
    icon: ReactNode;
};

// ==========================================
// SCANNER CONFIGURATION
// ==========================================

const scannerConfig: Record<
    DashboardScannerType,
    ScannerConfig
> = {
    CLAMAV: {
        name: "ClamAV",
        description: "Malware detection",
        iconClass: "bg-emerald-50 text-emerald-600",
        icon: (
            <>
                <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
                <path d="m9 12 2 2 4-4" />
            </>
        ),
    },

    SEMGREP: {
        name: "Semgrep",
        description: "Static code analysis",
        iconClass: "bg-violet-50 text-violet-600",
        icon: (
            <>
                <path d="m8 6-6 6 6 6M16 6l6 6-6 6" />
                <path d="m14 4-4 16" />
            </>
        ),
    },

    TRIVY: {
        name: "Trivy",
        description: "Vulnerability scanning",
        iconClass: "bg-blue-50 text-blue-600",
        icon: (
            <>
                <path d="m12 3 9 5v8l-9 5-9-5V8Z" />
                <path d="m3 8 9 5 9-5M12 13v8" />
                <path d="m7.5 5.5 9 5" />
            </>
        ),
    },

    OSV_SCANNER: {
        name: "OSV Scanner",
        description: "Dependency vulnerabilities",
        iconClass: "bg-amber-50 text-amber-600",
        icon: (
            <>
                <rect x="9" y="2" width="6" height="6" rx="1" />
                <rect x="2" y="16" width="6" height="6" rx="1" />
                <rect x="16" y="16" width="6" height="6" rx="1" />
                <path d="M12 8v4M5 16v-4h14v4" />
            </>
        ),
    },

    GITLEAKS: {
        name: "Gitleaks",
        description: "Secret detection",
        iconClass: "bg-cyan-50 text-cyan-600",
        icon: (
            <>
                <circle cx="8" cy="8" r="5" />
                <path d="m12 12 9 9M17 17l3-3M14 14l3-3" />
            </>
        ),
    },

    OWASP_ZAP: {
        name: "OWASP ZAP",
        description: "Web application security",
        iconClass: "bg-rose-50 text-rose-600",
        icon: (
            <>
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20" />
                <ellipse cx="12" cy="12" rx="4" ry="10" />
            </>
        ),
    },
};

// ==========================================
// SCANNER EXECUTION CARD
// ==========================================

export default function ScannerExecutionCard({
    scanner,
}: ScannerExecutionCardProps) {
    const config = scannerConfig[scanner.scanner];

    const execution = scanner.latestExecution;

    const duration = execution
        ? formatScanDuration(
            execution.startedAt,
            execution.finishedAt
        )
        : "—";

    return (
        <article className="
            flex h-full min-w-0 flex-col
            rounded-xl border border-slate-200
            bg-white p-4
            transition-shadow hover:shadow-sm
        ">
            {/* SCANNER HEADER */}
            <div className="flex items-center gap-3">
                <div
                    aria-hidden="true"
                    className={`
                        flex h-11 w-11 shrink-0
                        items-center justify-center
                        rounded-xl
                        ${config.iconClass}
                    `}
                >
                    <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        {config.icon}
                    </svg>
                </div>

                <div className="min-w-0">
                    <h3 className="font-semibold text-slate-900">
                        {config.name}
                    </h3>

                    <p className="mt-0.5 text-xs text-slate-500">
                        {config.description}
                    </p>
                </div>
            </div>

            {/* EXECUTION STATUS */}
            <div className="mt-4">
                <ScanStatusBadge
                    status={execution?.status ?? null}
                />
            </div>

            {/* EXECUTION METRICS */}
            <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">
                        Findings
                    </p>

                    <p className="
                        mt-1 text-xl font-semibold
                        tabular-nums text-slate-900
                    ">
                        {execution
                            ? execution.findingCount.toLocaleString("en-US")
                            : "—"}
                    </p>
                </div>

                <div className="rounded-lg bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">
                        Duration
                    </p>

                    <p className="
                        mt-1 text-xl font-semibold
                        tabular-nums text-slate-900
                    ">
                        {duration}
                    </p>
                </div>
            </div>

            {/* EXECUTION DETAILS */}
            <dl className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">
                        Started
                    </dt>

                    <dd className="text-right text-slate-700">
                        {formatScanDate(
                            execution?.startedAt ?? null
                        )}
                    </dd>
                </div>

                <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">
                        Finished
                    </dt>

                    <dd className="text-right text-slate-700">
                        {formatScanDate(
                            execution?.finishedAt ?? null
                        )}
                    </dd>
                </div>

                <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">
                        Exit code
                    </dt>

                    <dd className="
                        font-mono font-medium
                        text-slate-700
                    ">
                        {execution?.exitCode ?? "—"}
                    </dd>
                </div>
            </dl>

            {/* EXECUTION ERROR */}
            {execution?.errorMessage && (
                <div className="
                    mt-4 break-words rounded-lg
                    border border-red-100
                    bg-red-50 p-3
                    text-xs leading-relaxed text-red-700
                ">
                    {execution.errorMessage}
                </div>
            )}

            {/* FOOTER */}
            <div className="mt-auto pt-4">
                <div className="
                    flex items-center justify-between gap-2
                    border-t border-slate-100 pt-3
                ">
                    <span className="text-xs text-slate-400">
                        Latest execution
                    </span>

                    {execution ? (
                        <Link
                            href={`/scans/${execution.scanJobId}`}
                            className="
                                inline-flex items-center gap-1
                                text-xs font-medium text-blue-600
                                hover:text-blue-700
                                hover:underline
                            "
                        >
                            View scan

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
                    ) : (
                        <span className="text-xs text-slate-400">
                            No scan history
                        </span>
                    )}
                </div>
            </div>
        </article>
    );
}