"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import {
    runScanAction,
    type RunScanState,
} from "@/app/scans/actions";

import type { ScanTarget } from "@/lib/api/scan-targets";

interface RunScanFormProps {
    targets: ScanTarget[];
}

const initialState: RunScanState = {
    error: null,
};

function SubmitButton({
    disabled,
}: {
    disabled: boolean;
}) {
    const { pending } = useFormStatus();

    return (
        <button
            type="submit"
            disabled={disabled || pending}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
            {pending ? "Queuing Scan..." : "Run Scan"}
        </button>
    );
}

export default function RunScanForm({
    targets,
}: RunScanFormProps) {
    const [state, formAction, isPending] = useActionState(
        runScanAction,
        initialState
    );

    return (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">
                Run Security Scan
            </h2>

            <p className="mt-1 text-sm text-slate-500">
                Select a scan target. Scanners will be automatically
                assigned based on the target type.
            </p>

            <form
                action={formAction}
                className="mt-5 flex flex-wrap items-end gap-3"
            >
                <div className="min-w-64 flex-1">
                    <label
                        htmlFor="targetId"
                        className="mb-2 block text-sm font-medium text-slate-700"
                    >
                        Scan Target
                    </label>

                    <select
                        id="targetId"
                        name="targetId"
                        required
                        disabled={targets.length === 0 || isPending}
                        defaultValue=""
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:opacity-50"
                    >
                        <option value="" disabled>
                            Select a scan target
                        </option>

                        {targets.map((target) => (
                            <option
                                key={target.id}
                                value={target.id}
                            >
                                {target.name} — {
                                    target.type === "LOCAL_DIRECTORY"
                                        ? "Local Directory"
                                        : "Web Application"
                                }
                            </option>
                        ))}
                    </select>
                </div>

                <SubmitButton
                    disabled={targets.length === 0}
                />
            </form>

            {state.error && (
                <p
                    role="alert"
                    className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                    {state.error}
                </p>
            )}

            {targets.length === 0 && (
                <p className="mt-3 text-sm text-amber-700">
                    No active local directory targets are available.
                </p>
            )}
        </section>
    );
}