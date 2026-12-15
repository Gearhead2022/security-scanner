"use client";

import Link from "next/link";

import { useEffect, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";

import ErrorState from "@/components/ui/ErrorState";

// ==========================================
// TYPES
// ==========================================

type ErrorPageProps = {
    error: Error & {
        digest?: string;
    };
    reset: () => void;
};

// ==========================================
// ERROR BOUNDARY
// ==========================================

export default function ErrorPage({
    error,
    reset,
}: ErrorPageProps) {
    const router = useRouter();
    const pathname = usePathname();

    const [isPending, startTransition] = useTransition();

    const isDashboard = pathname === "/";

    // ==========================================
    // ERROR LOGGING
    // ==========================================

    useEffect(() => {
        console.error("[PAGE ERROR]", error);
    }, [error]);

    // ==========================================
    // RETRY
    // ==========================================

    function handleRetry() {
        startTransition(() => {
            router.refresh();
            reset();
        });
    }

    return (
        <main className="w-full min-w-0 p-4 sm:p-6 lg:p-8">
            <div className="w-full space-y-6">

                {/* PAGE HEADER */}
                <div>
                    <h1 className="
                        text-2xl font-bold
                        tracking-tight text-slate-900
                    ">
                        {isDashboard
                            ? "Security Dashboard"
                            : "Security Scanner"}
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        {isDashboard
                            ? "Monitor security findings, scan coverage and activity."
                            : "An error occurred while loading this page."}
                    </p>
                </div>

                {/* ERROR STATE */}
                <ErrorState
                    title={
                        isDashboard
                            ? "Unable to load dashboard"
                            : "Unable to load page"
                    }
                    description="
                        The requested information could not
                        be retrieved. Please verify that
                        the required services are running
                        and try again.
                    "
                    footer={
                        <>
                            <p>
                                Check that your local security
                                scanner services are running.
                            </p>

                            {error.digest && (
                                <p className="mt-2 font-mono">
                                    Error reference: {error.digest}
                                </p>
                            )}
                        </>
                    }
                >
                    {/* RETRY BUTTON */}
                    <button
                        type="button"
                        onClick={handleRetry}
                        disabled={isPending}
                        className="
                            inline-flex items-center
                            justify-center gap-2
                            rounded-lg bg-blue-600
                            px-4 py-2.5
                            text-sm font-medium text-white
                            transition-colors
                            hover:bg-blue-700
                            disabled:cursor-not-allowed
                            disabled:opacity-60
                            focus-visible:outline-2
                            focus-visible:outline-offset-2
                            focus-visible:outline-blue-600
                        ">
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
                            ? "Retrying..."
                            : "Try again"}
                    </button>

                    {/* NAVIGATION */}
                    <Link
                        href={isDashboard ? "/scans" : "/"}
                        className="
                            inline-flex items-center
                            justify-center rounded-lg
                            border border-slate-200
                            bg-white px-4 py-2.5
                            text-sm font-medium
                            text-slate-600
                            transition-colors
                            hover:bg-slate-50
                            hover:text-slate-900
                        "
                    >
                        {isDashboard
                            ? "Scan History"
                            : "Back to Dashboard"}
                    </Link>
                </ErrorState>

            </div>
        </main>
    );
}