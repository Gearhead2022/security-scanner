import Link from "next/link";

import { getProjects } from "@/lib/api/projects";
import { getScanTargets } from "@/lib/api/scan-targets";
import CreateProjectModal from "@/components/projects/CreateProjectModal";
import EditProjectModal from "@/components/projects/EditProjectModal";
import DeleteProjectModal from "@/components/projects/DeleteProjectModal";

export default async function ProjectsPage() {
    const [projects, targets] = await Promise.all([
        getProjects(),
        getScanTargets(),
    ]);

    /* ==========================================
       GROUP TARGET COUNTS BY PROJECT
    ========================================== */

    const targetCounts = new Map<
        string,
        {
            total: number;
            active: number;
        }
    >();

    for (const target of targets) {
        const counts = targetCounts.get(target.projectId) ?? {
            total: 0,
            active: 0,
        };

        counts.total += 1;

        if (target.isActive) {
            counts.active += 1;
        }

        targetCounts.set(target.projectId, counts);
    }

    return (
        <main className="min-h-screen bg-slate-50 p-4 sm:p-8">
            <div className="mx-auto space-y-6">

                {/* PAGE HEADER */}

                <div>
                    <Link
                        href="/scans"
                        className="text-sm text-blue-600 hover:underline"
                    >
                        Back to Scan History
                    </Link>

                    <div className="
                        mt-4
                        flex flex-col gap-4
                        sm:flex-row
                        sm:items-center
                        sm:justify-between
                    ">
                        <div>
                            <h1 className="text-2xl font-semibold text-slate-900">
                                Projects
                            </h1>

                            <p className="mt-1 text-sm text-slate-500">
                                Manage and organize your security scanning projects.
                            </p>
                        </div>

                        <CreateProjectModal />
                    </div>
                </div>

                {/* SUMMARY CARDS */}

                <div className="grid gap-4 sm:grid-cols-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-500">
                            Total Projects
                        </p>

                        <p className="mt-2 text-3xl font-semibold text-slate-900">
                            {projects.length}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-500">
                            Total Scan Targets
                        </p>

                        <p className="mt-2 text-3xl font-semibold text-slate-900">
                            {targets.length}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5">
                        <p className="text-sm font-medium text-slate-500">
                            Active Targets
                        </p>

                        <p className="mt-2 text-3xl font-semibold text-emerald-600">
                            {
                                targets.filter(
                                    (target) => target.isActive
                                ).length
                            }
                        </p>
                    </div>
                </div>

                {/* PROJECT LIST */}

                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold text-slate-900">
                            All Projects
                        </h2>

                        <span className="text-sm text-slate-500">
                            {projects.length} projects
                        </span>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {projects.map((project) => {
                            const counts = targetCounts.get(project.id) ?? {
                                total: 0,
                                active: 0,
                            };

                            return (
                                <article
                                    key={project.id}
                                    className="
                                        flex min-w-0 flex-col
                                        rounded-xl
                                        border border-slate-200
                                        bg-white
                                        p-5
                                        transition-shadow
                                        hover:shadow-sm
                                    "
                                >
                                    {/* PROJECT INFORMATION */}

                                    <div className="flex-1">
                                        <h3 className="break-words text-base font-semibold text-slate-900">
                                            {project.name}
                                        </h3>

                                        <p className="mt-2 line-clamp-3 break-words text-sm leading-relaxed text-slate-500">
                                            {project.description ||
                                                "No description provided."}
                                        </p>
                                    </div>

                                    {/* TARGET STATISTICS */}

                                    <div className="mt-5 grid grid-cols-2 gap-3">
                                        <div className="rounded-lg bg-slate-50 p-3">
                                            <p className="text-xs text-slate-500">
                                                Scan Targets
                                            </p>

                                            <p className="mt-1 text-xl font-semibold text-slate-900">
                                                {counts.total}
                                            </p>
                                        </div>

                                        <div className="rounded-lg bg-emerald-50 p-3">
                                            <p className="text-xs text-emerald-700">
                                                Active Targets
                                            </p>

                                            <p className="mt-1 text-xl font-semibold text-emerald-700">
                                                {counts.active}
                                            </p>
                                        </div>
                                    </div>

                                    {/* PROJECT FOOTER */}

                                    <div className="
                                        mt-5
                                        flex flex-wrap
                                        items-center
                                        justify-between
                                        gap-2
                                        border-t border-slate-100
                                        pt-4
                                    ">
                                        <p className="text-xs text-slate-500">
                                            Created{" "}
                                            {new Date(
                                                project.createdAt
                                            ).toLocaleDateString()}
                                        </p>

                                        <p className="text-xs text-slate-500">
                                            Updated{" "}
                                            {new Date(
                                                project.updatedAt
                                            ).toLocaleDateString()}
                                        </p>
                                    </div>

                                    {/* PROJECT ACTIONS */}

                                    <div className="
                                        mt-4 flex flex-wrap
                                        items-center justify-between gap-2
                                    ">
                                        <Link
                                            href={`/scan-targets?projectId=${encodeURIComponent(project.id)}`}
                                            className="
                                                rounded-lg border border-blue-200
                                                bg-blue-50 px-3 py-2
                                                text-sm font-medium text-blue-700
                                                transition-colors
                                                hover:bg-blue-100
                                            "
                                        >
                                            View Targets
                                        </Link>

                                        <div className="flex items-center gap-2">
                                            <EditProjectModal
                                                project={project}
                                            />

                                            <DeleteProjectModal
                                                project={project}
                                                targetCount={counts.total}
                                            />
                                        </div>
                                    </div>

                                </article>
                            );
                        })}
                    </div>

                    {/* EMPTY STATE */}

                    {projects.length === 0 && (
                        <div className="
                            rounded-xl
                            border border-dashed border-slate-300
                            bg-white
                            px-6 py-16
                            text-center
                        ">
                            <h3 className="font-semibold text-slate-900">
                                No projects yet
                            </h3>

                            <p className="mt-2 text-sm text-slate-500">
                                Your security scanning projects will appear here.
                            </p>
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}