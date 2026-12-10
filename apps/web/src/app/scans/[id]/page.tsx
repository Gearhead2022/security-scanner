import Link from "next/link";
import { notFound } from "next/navigation";
import { getScanJob, getScanExecutions, getScanFindings } from "@/lib/api/scan-jobs";
import ScanStatusRefresh from "@/components/scans/ScanStatusRefresh";
import { getFindingLocation } from "@/lib/utils/finding-location";
import SeverityBadge from "@/components/scans/SeverityBadge";
import FindingDetailsModal from "@/components/scans/FindingDetailsModal";
import FindingsFilters from "@/components/scans/FindingsFilters";

interface PageProps {
    params: Promise<{ id: string }>;

    searchParams: Promise<{
        page?: string;
        limit?: string;
        severity?: string;
        scanner?: string;
    }>;
}

export default async function ScanDetailsPage({
    params,
    searchParams,
}: PageProps) {
    const { id } = await params;
    const query = await searchParams;

    const parsePositiveInt = (
        value: string | undefined,
        fallback: number
    ) => {
        const number = Number(value);

        return value && Number.isSafeInteger(number) && number > 0
            ? number
            : fallback;
    };

    const page = parsePositiveInt(query.page, 1);

    const requestedLimit = parsePositiveInt(query.limit, 20);
    const limit = [10, 20, 50].includes(requestedLimit)
        ? requestedLimit
        : 20;

    const severities = [
        "CRITICAL",
        "HIGH",
        "MEDIUM",
        "LOW",
        "INFO",
        "UNKNOWN",
    ] as const;

    const severity = severities.find(
        (value) => value === query.severity
    );

    const scanners = [
        "GITLEAKS",
        "TRIVY",
        "SEMGREP",
        "OSV_SCANNER",
        "CLAMAV",
        "OWASP_ZAP",
    ] as const;

    const scanner = scanners.find(
        (value) => value === query.scanner
    );

    // The API returns 404 for unknown scan jobs.
    // Validate the UUID before requesting data.
    const uuidPattern =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (!uuidPattern.test(id)) {
        notFound();
    }

    const [job, executions, findingsResponse] =
        await Promise.all([
            getScanJob(id),
            getScanExecutions(id),
            getScanFindings(id, {
                page,
                limit,
                severity,
                scanner,
            }),
        ]);

    const availableScanners = [
        ...new Set(
            executions.map(
                (execution) => execution.scanner
            )
        ),
    ].sort();

    const findings = findingsResponse.data;

    const pagination = findingsResponse.pagination;

    function buildFindingsUrl(
        nextPage: number,
        nextLimit = limit,
        nextSeverity = severity,
        nextScanner = scanner
    ) {
        const params = new URLSearchParams({
            page: String(nextPage),
            limit: String(nextLimit),
        });

        if (nextSeverity) {
            params.set("severity", nextSeverity);
        }

        if (nextScanner) {
            params.set("scanner", nextScanner);
        }

        return `/scans/${encodeURIComponent(id)}?${params.toString()}`;
    }

    return (
        <main className="min-h-screen bg-slate-50 p-8">
            <ScanStatusRefresh status={job.status} />
            <div className="mx-auto space-y-8">
                <div>
                    <Link
                        href="/scans"
                        className="text-sm text-blue-600 hover:underline"
                    >
                        Back to Scan History
                    </Link>

                    <h1 className="mt-4 text-2xl font-semibold text-slate-900">
                        Scan Details
                    </h1>

                    <p className="mt-2 break-all font-mono text-xs text-slate-500">
                        {job.id}
                    </p>
                </div>

                <section className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="mb-4 text-lg font-semibold text-slate-900">
                        Scan Information
                    </h2>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <p className="text-sm text-slate-500">Status</p>
                            <p className="font-medium text-slate-900">
                                {job.status}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-slate-500">Target ID</p>
                            <p className="break-all font-mono text-xs text-slate-900">
                                {job.targetId}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-slate-500">Requested</p>
                            <p className="text-sm text-slate-900">
                                {new Date(job.requestedAt).toLocaleString()}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-slate-500">Finished</p>
                            <p className="text-sm text-slate-900">
                                {job.finishedAt
                                    ? new Date(job.finishedAt).toLocaleString()
                                    : "Not finished"}
                            </p>
                        </div>
                    </div>
                </section>

                {/* ==========================================
                    SCANNER EXECUTIONS
                ========================================== */}

                <section className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="mb-1 text-lg font-semibold text-slate-900">
                        Scanner Executions
                    </h2>

                    <p className="mb-4 text-sm text-slate-500">
                        {executions.length} scanner executions
                    </p>

                    <div className="
                        overflow-x-auto
                        rounded-xl
                        border border-slate-200
                    ">
                        <table className="
                            w-full
                            min-w-[800px]
                            text-left
                            text-sm
                        ">
                            <thead className="
                                border-b border-slate-200
                                bg-slate-50
                                text-xs
                                font-semibold
                                uppercase
                                tracking-wide
                                text-slate-600
                            ">
                                <tr>
                                    <th className="px-4 py-3">Scanner</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Started</th>
                                    <th className="px-4 py-3">Finished</th>
                                    <th className="px-4 py-3">Duration</th>
                                    <th className="px-4 py-3">Exit Code</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {executions.map((execution) => {
                                    const duration =
                                        execution.startedAt &&
                                            execution.finishedAt
                                            ? Math.max(
                                                0,
                                                Math.round(
                                                    (
                                                        new Date(
                                                            execution.finishedAt
                                                        ).getTime() -
                                                        new Date(
                                                            execution.startedAt
                                                        ).getTime()
                                                    ) / 1000
                                                )
                                            )
                                            : null;

                                    const statusClassName =
                                        execution.status === "COMPLETED"
                                            ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                            : execution.status === "FAILED"
                                                ? "bg-red-50 text-red-700 ring-red-200"
                                                : execution.status === "RUNNING"
                                                    ? "bg-blue-50 text-blue-700 ring-blue-200"
                                                    : "bg-slate-100 text-slate-600 ring-slate-200";

                                    return (
                                        <tr
                                            key={execution.id}
                                            className="
                                                align-top
                                                transition-colors
                                                hover:bg-slate-50
                                            "
                                        >
                                            {/* SCANNER */}

                                            <td className="
                                                whitespace-nowrap
                                                px-4 py-4
                                                font-medium
                                                text-slate-900
                                            ">
                                                {execution.scanner}
                                            </td>

                                            {/* STATUS */}

                                            <td className="px-4 py-4">
                                                <span
                                                    className={`
                                                    inline-flex
                                                    rounded-md
                                                    px-2.5 py-1
                                                    text-xs
                                                    font-semibold
                                                    ring-1 ring-inset
                                                    ${statusClassName}
                                                `}
                                                >
                                                    {execution.status}
                                                </span>

                                                {execution.errorMessage && (
                                                    <p className="
                                                        mt-2
                                                        max-w-xs
                                                        break-words
                                                        text-xs
                                                        text-red-600
                                                    ">
                                                        {execution.errorMessage}
                                                    </p>
                                                )}
                                            </td>

                                            {/* STARTED */}

                                            <td className="
                                                whitespace-nowrap
                                                px-4 py-4
                                                text-xs
                                                text-slate-600
                                            ">
                                                {execution.startedAt
                                                    ? new Date(
                                                        execution.startedAt
                                                    ).toLocaleString()
                                                    : "—"}
                                            </td>

                                            {/* FINISHED */}

                                            <td className="
                                                whitespace-nowrap
                                                px-4 py-4
                                                text-xs
                                                text-slate-600
                                            ">
                                                {execution.finishedAt
                                                    ? new Date(
                                                        execution.finishedAt
                                                    ).toLocaleString()
                                                    : "—"}
                                            </td>

                                            {/* DURATION */}

                                            <td className="
                                                whitespace-nowrap
                                                px-4 py-4
                                                text-sm
                                                text-slate-600
                                            ">
                                                {duration !== null
                                                    ? duration >= 60
                                                        ? `${Math.floor(duration / 60)}m ${duration % 60}s`
                                                        : `${duration}s`
                                                    : "—"}
                                            </td>

                                            {/* EXIT CODE */}

                                            <td className="
                                                px-4 py-4
                                                font-mono
                                                text-sm
                                                text-slate-700
                                            ">
                                                {execution.exitCode ?? "—"}
                                            </td>
                                        </tr>
                                    );
                                })}

                                {executions.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-4 py-12 text-center"
                                        >
                                            <p className="font-medium text-slate-700">
                                                No scanner executions
                                            </p>

                                            <p className="mt-1 text-sm text-slate-500">
                                                Scanner execution results will appear here.
                                            </p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
                {/* ==========================================
                    FINDINGS
                ========================================== */}

                <section className="rounded-xl border border-slate-200 bg-white p-6">

                    {/* SECTION HEADER */}

                    <h2 className="mb-1 text-lg font-semibold text-slate-900">
                        Findings
                    </h2>

                    <p className="mb-4 text-sm text-slate-500">
                        {pagination.total} matching findings
                    </p>

                    {/* AUTOMATIC FILTERS */}

                    <FindingsFilters
                        severity={severity}
                        scanner={scanner}
                        limit={limit}
                        severities={severities}
                        availableScanners={availableScanners}
                    />

                    {/* FINDINGS TABLE */}

                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                        <table className="w-full min-w-[900px] text-left text-sm">
                            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                                <tr>
                                    <th className="px-4 py-3">
                                        Severity
                                    </th>

                                    <th className="px-4 py-3">
                                        Scanner
                                    </th>

                                    <th className="px-4 py-3">
                                        Title
                                    </th>

                                    <th className="px-4 py-3">
                                        Affected Location
                                    </th>

                                    <th className="px-4 py-3">
                                        Line
                                    </th>

                                    <th className="px-4 py-3 text-right">
                                        Action
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {findings.map((finding) => {
                                    const location =
                                        getFindingLocation(finding);

                                    return (
                                        <tr
                                            key={finding.id}
                                            className="align-toptransition-colorshover:bg-slate-50">
                                            {/* SEVERITY */}

                                            <td className="px-4 py-4">
                                                <SeverityBadge
                                                    severity={finding.severity}
                                                />
                                            </td>

                                            {/* SCANNER */}

                                            <td className="whitespace-nowrappx-4 py-4 text-xs font-medium text-slate-700">
                                                {finding.scannerExecution.scanner}
                                            </td>

                                            {/* TITLE */}

                                            <td className="px-4 py-4 font-medium text-slate-900">
                                                {finding.title}
                                            </td>

                                            {/* AFFECTED LOCATION */}

                                            <td className="px-4 py-4">
                                                <div className="space-y-1">
                                                    {location.type !== "UNKNOWN" && (
                                                        <span className="text-xs font-medium text-slate-500">
                                                            {location.type === "URL"
                                                                ? "URL"
                                                                : "File"}
                                                        </span>
                                                    )}

                                                    <p className="max-w-xs break-all font-mono text-xs text-slate-600">
                                                        {location.value ?? "—"}
                                                    </p>

                                                    {location.additionalCount > 0 && (
                                                        <p className="text-xs font-medium text-blue-600">
                                                            +{location.additionalCount} more{" "}
                                                            {location.additionalCount === 1
                                                                ? "URL"
                                                                : "URLs"}
                                                        </p>
                                                    )}
                                                </div>
                                            </td>

                                            {/* LINE NUMBER */}

                                            <td className="px-4 py-4 text-sm text-slate-600">
                                                {finding.lineNumber ?? "—"}
                                            </td>

                                            {/* ACTION */}

                                            <td className="whitespace-nowrap px-4 py-4 text-right">
                                                <FindingDetailsModal
                                                    finding={finding}
                                                />
                                            </td>
                                        </tr>
                                    );
                                })}

                                {/* EMPTY STATE */}

                                {findings.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="px-4 py-12 text-center"
                                        >
                                            <p className="font-medium text-slate-700">
                                                No findings found
                                            </p>

                                            <p className="mt-1 text-sm text-slate-500">
                                                {severity || scanner
                                                    ? "No findings match the selected filters."
                                                    : "No findings recorded for this scan."}
                                            </p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* PAGINATION */}

                    <div className="mt-5flex flex-wrapitems-centerjustify-betweengap-4border-t border-slate-200pt-4">
                        <p className="text-sm text-slate-500">
                            Page {page} of {Math.max(1, pagination.totalPages)}
                            {" · "}
                            {pagination.total} matching findings
                        </p>

                        <div className="flex gap-2">

                            {page > 1 ? (
                                <Link
                                    href={buildFindingsUrl(page - 1)}
                                    scroll={false}
                                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50">
                                    Previous
                                </Link>
                            ) : (
                                <span
                                    aria-disabled="true"
                                    className="cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-400">
                                    Previous
                                </span>
                            )}

                            {page < pagination.totalPages ? (
                                <Link
                                    href={buildFindingsUrl(page + 1)}
                                    scroll={false}
                                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50">
                                    Next
                                </Link>
                            ) : (
                                <span
                                    aria-disabled="true"
                                    className="cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-400">
                                    Next
                                </span>
                            )}
                        </div>
                    </div>
                </section>
            </div >
        </main >
    );
}