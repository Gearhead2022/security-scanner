"use client";

import { useTransition } from "react";
import {
    usePathname,
    useRouter,
    useSearchParams,
} from "next/navigation";

interface FindingsFiltersProps {
    severity?: string;
    scanner?: string;
    limit: number;
    severities: readonly string[];
    availableScanners: readonly string[];
}

const selectClassName = `
    h-10
    rounded-lg
    border border-slate-300
    bg-white
    px-3
    text-sm
    font-medium
    text-slate-700
    outline-none
    transition-colors
    hover:border-slate-400
    focus:border-blue-500
    focus:ring-2
    focus:ring-blue-100
    disabled:cursor-wait
    disabled:opacity-60
`;

const labelClassName =
    "text-sm font-medium text-slate-600";

export default function FindingsFilters({
    severity,
    scanner,
    limit,
    severities,
    availableScanners,
}: FindingsFiltersProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [isPending, startTransition] = useTransition();

    /* ==========================================
       UPDATE FILTER
    ========================================== */

    function updateFilter(
        name: "severity" | "scanner" | "limit",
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

        // Reset pagination whenever a filter changes.
        params.set("page", "1");

        startTransition(() => {
            router.replace(
                `${pathname}?${params.toString()}`,
                {
                    scroll: false,
                }
            );
        });
    }

    return (
        <div className="
            mb-5
            rounded-xl
            border border-slate-200
            bg-slate-50
            p-4
        ">
            <div className="
                flex flex-wrap
                items-end
                gap-4
            ">

                {/* SEVERITY FILTER */}

                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor="severity"
                        className={labelClassName}
                    >
                        Severity
                    </label>

                    <select
                        id="severity"
                        value={severity ?? ""}
                        disabled={isPending}
                        onChange={(event) =>
                            updateFilter(
                                "severity",
                                event.target.value
                            )
                        }
                        className={selectClassName}
                    >
                        <option value="">
                            All severities
                        </option>

                        {severities.map((value) => (
                            <option
                                key={value}
                                value={value}
                            >
                                {value}
                            </option>
                        ))}
                    </select>
                </div>

                {/* SCANNER FILTER */}

                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor="scanner"
                        className={labelClassName}
                    >
                        Scanner
                    </label>

                    <select
                        id="scanner"
                        value={scanner ?? ""}
                        disabled={isPending}
                        onChange={(event) =>
                            updateFilter(
                                "scanner",
                                event.target.value
                            )
                        }
                        className={selectClassName}
                    >
                        <option value="">
                            All scanners
                        </option>

                        {scanner &&
                            !availableScanners.includes(scanner) && (
                                <option value={scanner}>
                                    {scanner}
                                </option>
                            )}

                        {availableScanners.map((value) => (
                            <option
                                key={value}
                                value={value}
                            >
                                {value}
                            </option>
                        ))}
                    </select>
                </div>

                {/* ROWS PER PAGE */}

                <div className="flex flex-col gap-1.5">
                    <label
                        htmlFor="limit"
                        className={labelClassName}
                    >
                        Rows
                    </label>

                    <select
                        id="limit"
                        value={limit}
                        disabled={isPending}
                        onChange={(event) =>
                            updateFilter(
                                "limit",
                                event.target.value
                            )
                        }
                        className={selectClassName}
                    >
                        <option value="10">10</option>
                        <option value="20">20</option>
                        <option value="50">50</option>
                    </select>
                </div>

                {/* LOADING INDICATOR */}

                <div
                    role="status"
                    aria-live="polite"
                    className="
                        flex h-10
                        items-center
                        gap-2
                        text-xs
                        font-medium
                        text-slate-500
                    "
                >
                    {isPending && (
                        <>
                            <span className="
                                h-4 w-4
                                animate-spin
                                rounded-full
                                border-2
                                border-slate-300
                                border-t-blue-600
                            " />

                            Updating findings...
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}