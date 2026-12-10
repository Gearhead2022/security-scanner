"use client";

import {
    useActionState,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import type { ScanTarget } from "@/lib/api/scan-targets";

import {
    deleteScanTargetAction,
    type ScanTargetActionState,
} from "@/app/scan-targets/actions";

import TargetTypeBadge from "./TargetTypeBadge";

/* ==========================================
   TYPES
========================================== */

interface DeleteScanTargetModalProps {
    target: ScanTarget;
}

interface DeleteScanTargetFormProps {
    target: ScanTarget;
    onClose: () => void;
    onSuccess: () => void;
    onPendingChange: (pending: boolean) => void;
}

const initialState: ScanTargetActionState = {
    success: false,
    error: null,
};

/* ==========================================
   DELETE SCAN TARGET FORM
========================================== */

function DeleteScanTargetForm({
    target,
    onClose,
    onSuccess,
    onPendingChange,
}: DeleteScanTargetFormProps) {

    const [state, formAction, isPending] = useActionState(
        deleteScanTargetAction,
        initialState
    );

    useEffect(() => {
        onPendingChange(isPending);
    }, [isPending, onPendingChange]);

    useEffect(() => {
        if (state.success) {
            onSuccess();
        }
    }, [state.success, onSuccess]);

    return (
        <form action={formAction}>

            <input
                type="hidden"
                name="id"
                value={target.id}
            />

            <div className="space-y-4 px-6 py-5">

                {/* GENERAL ERROR */}

                {state.error && (
                    <div
                        role="alert"
                        className="
                            rounded-lg border border-red-200
                            bg-red-50 px-4 py-3
                            text-sm leading-relaxed
                            text-red-700
                        "
                    >
                        {state.error}
                    </div>
                )}

                <p className="text-sm leading-relaxed text-slate-600">
                    Are you sure you want to delete
                    the following scan target?
                </p>

                {/* TARGET INFORMATION */}

                <div className="
                    space-y-3 rounded-lg
                    border border-slate-200
                    bg-slate-50 p-4
                ">
                    <p className="
                        break-words font-semibold
                        text-slate-900
                    ">
                        {target.name}
                    </p>

                    <TargetTypeBadge type={target.type} />

                    <p className="
                        break-all font-mono
                        text-xs leading-relaxed
                        text-slate-500
                    ">
                        {target.location}
                    </p>
                </div>

                {/* DELETE WARNING */}

                <div className="
                    rounded-lg border border-red-200
                    bg-red-50 p-4
                    text-sm leading-relaxed
                    text-red-700
                ">
                    This action is permanent and cannot
                    be undone.
                </div>

                {/* HISTORY PROTECTION */}

                <div className="
                    rounded-lg border border-slate-200
                    bg-slate-50 p-3
                    text-xs leading-relaxed
                    text-slate-600
                ">
                    Targets with existing scan history
                    cannot be deleted. You can deactivate
                    those targets instead.
                </div>

            </div>

            {/* FOOTER */}

            <div className="
                flex items-center justify-end gap-3
                border-t border-slate-200
                bg-slate-50 px-6 py-4
            ">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={isPending}
                    className="
                        rounded-lg border border-slate-300
                        bg-white px-4 py-2.5
                        text-sm font-medium text-slate-700
                        hover:bg-slate-100
                        disabled:opacity-50
                    "
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    disabled={isPending}
                    className="
                        inline-flex items-center
                        justify-center gap-2
                        rounded-lg bg-red-600
                        px-4 py-2.5
                        text-sm font-medium text-white
                        hover:bg-red-700
                        disabled:cursor-not-allowed
                        disabled:opacity-50
                    "
                >
                    {isPending && (
                        <span className="
                            h-4 w-4 animate-spin
                            rounded-full
                            border-2 border-white/30
                            border-t-white
                        " />
                    )}

                    {isPending
                        ? "Deleting..."
                        : "Delete Target"}
                </button>
            </div>
        </form>
    );
}

/* ==========================================
   DELETE SCAN TARGET MODAL
========================================== */

export default function DeleteScanTargetModal({
    target,
}: DeleteScanTargetModalProps) {

    const dialogRef = useRef<HTMLDialogElement>(null);

    const [formKey, setFormKey] = useState(0);
    const [isPending, setIsPending] = useState(false);

    function openModal() {
        setFormKey((previous) => previous + 1);
        dialogRef.current?.showModal();
    }

    function closeModal() {
        if (isPending) return;

        dialogRef.current?.close();
    }

    const handleSuccess = useCallback(() => {
        setIsPending(false);
        dialogRef.current?.close();
    }, []);

    return (
        <>
            <button
                type="button"
                onClick={openModal}
                className="
                    rounded-lg border border-red-200
                    bg-white px-3 py-2
                    text-sm font-medium text-red-600
                    hover:bg-red-50
                "
            >
                Delete
            </button>

            <dialog
                ref={dialogRef}
                aria-labelledby={`delete-target-title-${target.id}`}
                onCancel={(event) => {
                    event.preventDefault();
                    closeModal();
                }}
                onClick={(event) => {
                    if (event.target === event.currentTarget) {
                        closeModal();
                    }
                }}
                className="
                    fixed inset-0 m-auto
                    w-[calc(100%-2rem)]
                    max-w-md max-h-[90dvh]
                    overflow-y-auto rounded-2xl
                    border border-slate-200
                    bg-white p-0
                    text-left text-slate-900
                    shadow-2xl backdrop:bg-slate-950/60
                "
            >
                <div className="
                    flex items-start justify-between gap-4
                    border-b border-slate-200
                    px-6 py-5
                ">
                    <div>
                        <h2
                            id={`delete-target-title-${target.id}`}
                            className="text-lg font-semibold"
                        >
                            Delete Scan Target
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Review the target before deletion.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={closeModal}
                        disabled={isPending}
                        aria-label="Close modal"
                        className="
                            rounded-lg px-2 py-1
                            text-xl text-slate-400
                            hover:bg-slate-100
                            disabled:opacity-50
                        "
                    >
                        ×
                    </button>
                </div>

                <DeleteScanTargetForm
                    key={formKey}
                    target={target}
                    onClose={closeModal}
                    onSuccess={handleSuccess}
                    onPendingChange={setIsPending}
                />
            </dialog>
        </>
    );
}