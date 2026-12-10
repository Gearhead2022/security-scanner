import Link from "next/link";

import {
    projectIdSchema,
    targetTypeSchema,
} from "@repo/shared";

import { getProjects } from "@/lib/api/projects";
import { getScanTargets } from "@/lib/api/scan-targets";

import ScanTargetFilters from "@/components/scan-targets/ScanTargetFilters";
import TargetTypeBadge from "@/components/scan-targets/TargetTypeBadge";
import CreateScanTargetModal from "@/components/scan-targets/CreateScanTargetModal";

import EditScanTargetModal from "@/components/scan-targets/EditScanTargetModal";
import DeleteScanTargetModal from "@/components/scan-targets/DeleteScanTargetModal";

interface PageProps {
    searchParams: Promise<{
        projectId?: string;
        status?: string;
        type?: string;
    }>;
}

export default async function ScanTargetsPage({
    searchParams,
}: PageProps) {

    const query = await searchParams;

    /* ==========================================
       VALIDATE FILTERS
    ========================================== */

    const projects = await getProjects();

    const projectValidation = projectIdSchema.safeParse(
        query.projectId
    );

    const projectId =
        projectValidation.success &&
            projects.some(
                (project) =>
                    project.id === projectValidation.data
            )
            ? projectValidation.data
            : undefined;

    const typeValidation = targetTypeSchema.safeParse(
        query.type
    );

    const type = typeValidation.success
        ? typeValidation.data
        : undefined;

    const status =
        query.status === "ACTIVE" ||
            query.status === "INACTIVE"
            ? query.status
            : undefined;

    /* ==========================================
       FETCH SCAN TARGETS
    ========================================== */

    const targets = await getScanTargets(projectId);

    /* ==========================================
       PROJECT LOOKUP
    ========================================== */

    const projectMap = new Map(
        projects.map((project) => [
            project.id,
            project.name,
        ])
    );

    /* ==========================================
       TARGET STATISTICS
    ========================================== */

    const activeCount = targets.filter(
        (target) => target.isActive
    ).length;

    const inactiveCount =
        targets.length - activeCount;

    /* ==========================================
       APPLY FILTERS
    ========================================== */

    const filteredTargets = targets.filter((target) => {

        if (type && target.type !== type) {
            return false;
        }

        if (status === "ACTIVE" && !target.isActive) {
            return false;
        }

        if (status === "INACTIVE" && target.isActive) {
            return false;
        }

        return true;
    });

    const hasFilters = Boolean(
        projectId || type || status
    );

    return (
        <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
            <div className="mx-auto space-y-6">

                {/* PAGE HEADER */}

                <div>
                    <Link
                        href="/projects"
                        className="text-sm text-blue-600 hover:underline"
                    >
                        Back to Projects
                    </Link>

                    <div className="
                        mt-4 flex flex-col gap-4
                        sm:flex-row sm:items-center
                        sm:justify-between
                    ">
                        <div>
                            <h1 className="text-2xl font-semibold text-slate-900">
                                Scan Targets
                            </h1>

                            <p className="mt-1 text-sm text-slate-500">
                                Manage directories, repositories,
                                and web applications registered
                                for security scanning.
                            </p>
                        </div>

                        <CreateScanTargetModal
                            projects={projects}
                            defaultProjectId={projectId}
                        />
                    </div>
                </div>

                {/* SUMMARY CARDS */}

                <div className="grid gap-4 sm:grid-cols-3">

                    <div className="
                        rounded-xl border border-slate-200
                        bg-white p-5
                    ">
                        <p className="text-sm font-medium text-slate-500">
                            Total Targets
                        </p>

                        <p className="mt-2 text-3xl font-semibold text-slate-900">
                            {targets.length}
                        </p>
                    </div>

                    <div className="
                        rounded-xl border border-slate-200
                        bg-white p-5
                    ">
                        <p className="text-sm font-medium text-slate-500">
                            Active Targets
                        </p>

                        <p className="mt-2 text-3xl font-semibold text-emerald-600">
                            {activeCount}
                        </p>
                    </div>

                    <div className="
                        rounded-xl border border-slate-200
                        bg-white p-5
                    ">
                        <p className="text-sm font-medium text-slate-500">
                            Inactive Targets
                        </p>

                        <p className="mt-2 text-3xl font-semibold text-slate-500">
                            {inactiveCount}
                        </p>
                    </div>
                </div>

                {/* TARGET LIST */}

                <section className="
                    space-y-5 rounded-xl
                    border border-slate-200
                    bg-white p-4 sm:p-6
                ">
                    <div className="
                        flex flex-wrap items-center
                        justify-between gap-2
                    ">
                        <h2 className="text-lg font-semibold text-slate-900">
                            Registered Scan Targets
                        </h2>

                        <span className="text-sm text-slate-500">
                            {filteredTargets.length} matching targets
                        </span>
                    </div>

                    {/* FILTERS */}

                    <ScanTargetFilters
                        projects={projects}
                        projectId={projectId}
                        status={status}
                        type={type}
                    />

                    {/* TABLE */}

                    <div className="
                        overflow-x-auto rounded-lg
                        border border-slate-200
                    ">
                        <table className="
                            w-full min-w-[1000px]
                            text-left text-sm
                        ">
                            <thead className="
                                border-b border-slate-200
                                bg-slate-50
                            ">
                                <tr>
                                    {[
                                        "Target Name",
                                        "Project",
                                        "Type",
                                        "Location",
                                        "Status",
                                        "Created",
                                        "Actions",
                                    ].map((heading) => (
                                        <th
                                            key={heading}
                                            scope="col"
                                            className="
                                                whitespace-nowrap
                                                px-4 py-3
                                                text-xs font-semibold
                                                uppercase tracking-wide
                                                text-slate-500
                                            "
                                        >
                                            {heading}
                                        </th>
                                    ))}
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">

                                {filteredTargets.map((target) => (
                                    <tr
                                        key={target.id}
                                        className="
                                            align-top
                                            transition-colors
                                            hover:bg-slate-50
                                        "
                                    >
                                        {/* TARGET NAME */}

                                        <td className="px-4 py-4">
                                            <p className="
                                                min-w-40 max-w-60
                                                break-words font-medium
                                                text-slate-900
                                            ">
                                                {target.name}
                                            </p>
                                        </td>

                                        {/* PROJECT */}

                                        <td className="px-4 py-4">
                                            <p className="
                                                min-w-32 max-w-48
                                                break-words text-slate-600
                                            ">
                                                {projectMap.get(
                                                    target.projectId
                                                ) ?? "Unknown Project"}
                                            </p>
                                        </td>

                                        {/* TARGET TYPE */}

                                        <td className="px-4 py-4">
                                            <TargetTypeBadge
                                                type={target.type}
                                            />
                                        </td>

                                        {/* LOCATION */}

                                        <td className="px-4 py-4">
                                            <p className="
                                                min-w-48 max-w-sm
                                                break-all font-mono
                                                text-xs leading-relaxed
                                                text-slate-600
                                            ">
                                                {target.location}
                                            </p>
                                        </td>

                                        {/* STATUS */}

                                        <td className="px-4 py-4">
                                            <span
                                                className={`
                                                    inline-flex items-center
                                                    gap-1.5 rounded-md
                                                    px-2.5 py-1
                                                    text-xs font-medium
                                                    ring-1 ring-inset
                                                    ${target.isActive
                                                        ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                                        : "bg-slate-100 text-slate-600 ring-slate-200"}
                                                `}
                                            >
                                                <span
                                                    className={`
                                                        h-1.5 w-1.5
                                                        rounded-full
                                                        ${target.isActive
                                                            ? "bg-emerald-500"
                                                            : "bg-slate-400"}
                                                    `}
                                                />

                                                {target.isActive
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>

                                        {/* CREATED DATE */}

                                        <td className="
                                            whitespace-nowrap
                                            px-4 py-4 text-slate-500
                                        ">
                                            {new Date(
                                                target.createdAt
                                            ).toLocaleDateString()}
                                        </td>

                                        {/* ACTIONS */}

                                        <td className="whitespace-nowrap px-4 py-4">
                                            <div className="flex items-center gap-2">

                                                <EditScanTargetModal
                                                    target={target}
                                                    projectName={
                                                        projectMap.get(target.projectId)
                                                        ?? "Unknown Project"
                                                    }
                                                />

                                                <DeleteScanTargetModal
                                                    target={target}
                                                />

                                            </div>
                                        </td>
                                    </tr>
                                ))}

                                {/* EMPTY STATE */}

                                {filteredTargets.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="px-6 py-16 text-center"
                                        >
                                            <p className="font-medium text-slate-900">
                                                {hasFilters
                                                    ? "No matching scan targets"
                                                    : "No scan targets yet"}
                                            </p>

                                            <p className="mt-2 text-sm text-slate-500">
                                                {hasFilters
                                                    ? "Try changing your selected filters."
                                                    : "Registered scan targets will appear here."}
                                            </p>

                                            {hasFilters && (
                                                <Link
                                                    href="/scan-targets"
                                                    scroll={false}
                                                    className="
                                                        mt-4 inline-block
                                                        text-sm font-medium
                                                        text-blue-600
                                                        hover:underline
                                                    "
                                                >
                                                    Clear Filters
                                                </Link>
                                            )}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </main>
    );
}