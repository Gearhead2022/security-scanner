"use client";

import { useRef } from "react";
import type { Finding } from "@/lib/api/scan-jobs";
import SeverityBadge from "@/components/scans/SeverityBadge";
import { getFindingLocation, getZapUrls } from "@/lib/utils/finding-location";
import FindingMetadataSection from "@/components/scans/FindingMetadataSection";

interface FindingDetailsModalProps {
    finding: Finding;
}

export default function FindingDetailsModal({
    finding,
}: FindingDetailsModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);

    const location = getFindingLocation(finding);

    const affectedUrls =
        finding.scannerExecution.scanner === "OWASP_ZAP"
            ? getZapUrls(finding.metadata)
            : [];

    function openModal() {
        dialogRef.current?.showModal();
    }

    function closeModal() {
        dialogRef.current?.close();
    }

    return (
        <>
            {/* ====================================
                TRIGGER BUTTON
            ==================================== */}

            <button
                type="button"
                onClick={openModal}
                className="
                    whitespace-nowrap
                    rounded-lg
                    border border-slate-300
                    bg-white
                    px-3 py-2
                    text-xs font-medium
                    text-slate-700
                    transition-colors
                    hover:border-blue-300
                    hover:bg-blue-50
                    hover:text-blue-700
                "
            >
                View Details
            </button>

            {/* ====================================
                FINDING DETAILS MODAL
            ==================================== */}

            <dialog
                ref={dialogRef}
                aria-labelledby={`finding-title-${finding.id}`}
                onClick={(event) => {
                    if (
                        event.target === event.currentTarget
                    ) {
                        closeModal();
                    }
                }}
                className="
                    fixed inset-0 m-auto
                    w-[calc(100%-2rem)]
                    max-w-3xl
                    max-h-[85dvh]
                    overflow-hidden
                    rounded-2xl
                    border border-slate-200
                    bg-white
                    p-0
                    text-left
                    text-slate-900
                    shadow-2xl
                    backdrop:bg-slate-950/60
                "
            >
                <div className="flex max-h-[85dvh] flex-col">

                    {/* HEADER */}

                    <div className="
                        flex shrink-0
                        items-center justify-between
                        border-b border-slate-200
                        px-6 py-5
                    ">
                        <div>
                            <h2
                                id={`finding-title-${finding.id}`}
                                className="text-lg font-semibold"
                            >
                                Finding Details
                            </h2>

                            <p className="mt-1 text-sm text-slate-500">
                                Security vulnerability information
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={closeModal}
                            aria-label="Close finding details"
                            className="
                                rounded-lg
                                px-3 py-1
                                text-xl
                                text-slate-500
                                hover:bg-slate-100
                                hover:text-slate-900
                            "
                        >
                            &times;
                        </button>
                    </div>

                    {/* SCROLLABLE CONTENT */}

                    <div className="
                        min-h-0
                        flex-1
                        space-y-6
                        overflow-y-auto
                        px-6 py-5
                    ">

                        {/* FINDING SUMMARY */}

                        <section className="space-y-3">
                            <div className="flex flex-wrap items-center gap-3">
                                <SeverityBadge
                                    severity={finding.severity}
                                />

                                <span className="
                                    rounded-md
                                    bg-slate-100
                                    px-2.5 py-1
                                    text-xs font-medium
                                    text-slate-700
                                ">
                                    {finding.scannerExecution.scanner}
                                </span>
                            </div>

                            <h3 className="
                                break-words
                                text-xl font-semibold
                                text-slate-900
                            ">
                                {finding.title}
                            </h3>
                        </section>

                        {/* GENERAL INFORMATION */}

                        <section className="
                            grid gap-4
                            rounded-xl
                            border border-slate-200
                            bg-slate-50
                            p-4
                            sm:grid-cols-2
                        ">
                            <div>
                                <p className="text-xs font-medium text-slate-500">
                                    Rule ID
                                </p>

                                <p className="mt-1 break-all font-mono text-sm">
                                    {finding.ruleId ?? "Not available"}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-medium text-slate-500">
                                    Line Number
                                </p>

                                <p className="mt-1 text-sm">
                                    {finding.lineNumber ?? "Not applicable"}
                                </p>
                            </div>

                            <div className="sm:col-span-2">
                                <p className="text-xs font-medium text-slate-500">
                                    Finding ID
                                </p>

                                <p className="mt-1 break-all font-mono text-xs">
                                    {finding.id}
                                </p>
                            </div>
                        </section>

                        {/* AFFECTED LOCATION */}

                        <section className="space-y-3">
                            <h4 className="text-sm font-semibold text-slate-900">
                                {affectedUrls.length > 0
                                    ? `Affected URLs (${affectedUrls.length})`
                                    : "Affected Location"}
                            </h4>

                            {affectedUrls.length > 0 ? (
                                <div className="
                                    max-h-60
                                    divide-y divide-slate-200
                                    overflow-y-auto
                                    rounded-xl
                                    border border-slate-200
                                    bg-slate-50
                                ">
                                    {affectedUrls.map((url, index) => (
                                        <div
                                            key={url}
                                            className="
                                                flex
                                                items-start
                                                gap-3
                                                px-4 py-3
                                            "
                                        >
                                            <span className="
                                                shrink-0
                                                text-xs
                                                font-medium
                                                text-slate-500
                                            ">
                                                {index + 1}.
                                            </span>

                                            <p className="
                                                min-w-0
                                                break-all
                                                font-mono
                                                text-xs
                                                text-slate-700
                                            ">
                                                {url}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="
                                    rounded-lg
                                    border border-slate-200
                                    bg-slate-50
                                    p-3
                                ">
                                    <p className="
                                        break-all
                                        font-mono
                                        text-xs
                                        text-slate-700
                                    ">
                                        {location.value ?? "Not available"}
                                    </p>
                                </div>
                            )}
                        </section>

                        {/* DESCRIPTION */}

                        <section className="space-y-2">
                            <h4 className="text-sm font-semibold">
                                Description
                            </h4>

                            <p className="
                                whitespace-pre-wrap
                                break-words
                                text-sm
                                leading-relaxed
                                text-slate-700
                            ">
                                {finding.description ??
                                    "No description available."}
                            </p>
                        </section>

                        {/* RECOMMENDED REMEDIATION */}

                        <section className="space-y-3">
                            <h4 className="text-sm font-semibold text-slate-900">
                                Recommended Remediation
                            </h4>

                            <div className="
                                rounded-xl
                                border border-blue-200
                                bg-blue-50
                                p-4
                            ">
                                <p className="
                                    whitespace-pre-wrap
                                    break-words
                                    text-sm
                                    leading-relaxed
                                    text-slate-700
                                ">
                                    {finding.remediation?.trim() ||
                                        "No remediation guidance is available for this finding."}
                                </p>
                            </div>
                        </section>

                        {/* SCANNER-SPECIFIC METADATA */}

                        <FindingMetadataSection finding={finding} />
                    </div>

                    {/* FOOTER */}

                    <div className="
                        flex shrink-0
                        justify-end
                        border-t border-slate-200
                        bg-slate-50
                        px-6 py-4
                    ">
                        <button
                            type="button"
                            onClick={closeModal}
                            className="
                                rounded-lg
                                border border-slate-300
                                bg-white
                                px-4 py-2
                                text-sm font-medium
                                text-slate-700
                                hover:bg-slate-100
                            "
                        >
                            Close
                        </button>
                    </div>
                </div>
            </dialog>
        </>
    );
}