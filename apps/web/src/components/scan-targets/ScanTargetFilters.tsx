"use client";

import { useTransition } from "react";

import {
    usePathname,
    useRouter,
    useSearchParams,
} from "next/navigation";

interface ScanTargetFiltersProps {
    projects: {
        id: string;
        name: string;
    }[];
    projectId?: string;
    status?: string;
    type?: string;
}

export default function ScanTargetFilters({
    projects,
    projectId,
    status,
    type,
}: ScanTargetFiltersProps) {

    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [isPending, startTransition] = useTransition();

    function updateFilter(
        name: "projectId" | "status" | "type",
        value: string
    ) {
        const params = new URLSearchParams(
            searchParams.toString()
        );

        if (value) {
            params.set(name, value);
        } else {
            params.delete(name);
        }

        const query = params.toString();

        startTransition(() => {
            router.replace(
                query ? `${pathname}?${query}` : pathname,
                { scroll: false }
            );
        });
    }

    const selectClassName = `
        h-10 w-full
        rounded-lg border border-slate-300
        bg-white px-3
        text-sm font-medium text-slate-700
        outline-none
        transition-colors
        hover:border-slate-400
        focus:border-blue-500
        focus:ring-2 focus:ring-blue-100
        disabled:cursor-wait
        disabled:opacity-60
    `;

    return (
        <div className="
            rounded-xl border border-slate-200
            bg-slate-50 p-4
        ">
            <div className="
                grid gap-4
                sm:grid-cols-2
                lg:grid-cols-3
            ">

                {/* PROJECT FILTER */}

                <div className="space-y-2">
                    <label
                        htmlFor="target-project-filter"
                        className="block text-xs font-medium text-slate-600"
                    >
                        Project
                    </label>

                    <select
                        id="target-project-filter"
                        value={projectId ?? ""}
                        disabled={isPending}
                        onChange={(event) =>
                            updateFilter(
                                "projectId",
                                event.target.value
                            )
                        }
                        className={selectClassName}
                    >
                        <option value="">All Projects</option>

                        {projects.map((project) => (
                            <option
                                key={project.id}
                                value={project.id}
                            >
                                {project.name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* TARGET TYPE FILTER */}

                <div className="space-y-2">
                    <label
                        htmlFor="target-type-filter"
                        className="block text-xs font-medium text-slate-600"
                    >
                        Target Type
                    </label>

                    <select
                        id="target-type-filter"
                        value={type ?? ""}
                        disabled={isPending}
                        onChange={(event) =>
                            updateFilter(
                                "type",
                                event.target.value
                            )
                        }
                        className={selectClassName}
                    >
                        <option value="">All Types</option>

                        <option value="LOCAL_DIRECTORY">
                            Local Directory
                        </option>

                        <option value="GIT_REPOSITORY">
                            Git Repository
                        </option>

                        <option value="WEB_APPLICATION">
                            Web Application
                        </option>
                    </select>
                </div>

                {/* STATUS FILTER */}

                <div className="space-y-2">
                    <label
                        htmlFor="target-status-filter"
                        className="block text-xs font-medium text-slate-600"
                    >
                        Status
                    </label>

                    <select
                        id="target-status-filter"
                        value={status ?? ""}
                        disabled={isPending}
                        onChange={(event) =>
                            updateFilter(
                                "status",
                                event.target.value
                            )
                        }
                        className={selectClassName}
                    >
                        <option value="">All Statuses</option>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                    </select>
                </div>
            </div>

            {isPending && (
                <div
                    role="status"
                    aria-live="polite"
                    className="
                        mt-3 flex items-center gap-2
                        text-xs text-slate-500
                    "
                >
                    <span className="
                        h-3.5 w-3.5 animate-spin rounded-full
                        border-2 border-slate-300
                        border-t-blue-600
                    " />

                    Updating scan targets...
                </div>
            )}
        </div>
    );
}