"use client";

import {
    useActionState,
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    targetTypeSchema,
    type TargetType,
} from "@repo/shared";

import type { ScanTarget } from "@/lib/api/scan-targets";

import {
    updateScanTargetAction,
    type ScanTargetActionState,
} from "@/app/scan-targets/actions";

import {
    targetTypeConfig,
} from "@/lib/utils/target-type-config";

/* ==========================================
   TYPES
========================================== */

interface EditScanTargetModalProps {
    target: ScanTarget;
    projectName: string;
}

interface EditScanTargetFormProps {
    target: ScanTarget;
    projectName: string;
    onClose: () => void;
    onSuccess: () => void;
    onPendingChange: (pending: boolean) => void;
}

const initialState: ScanTargetActionState = {
    success: false,
    error: null,
};

/* ==========================================
   EDIT SCAN TARGET FORM
========================================== */

function EditScanTargetForm({
    target,
    projectName,
    onClose,
    onSuccess,
    onPendingChange,
}: EditScanTargetFormProps) {

    const [state, formAction, isPending] = useActionState(
        updateScanTargetAction,
        initialState
    );

    const [name, setName] = useState(target.name);

    const [type, setType] = useState<TargetType>(
        target.type
    );

    const [location, setLocation] = useState(
        target.location
    );

    const [isActive, setIsActive] = useState(
        target.isActive
    );

    const config = targetTypeConfig[type];

    const hasChanges =
        name.trim() !== target.name ||
        type !== target.type ||
        location.trim() !== target.location ||
        isActive !== target.isActive;

    const hasLocationChanges =
        type !== target.type ||
        location.trim() !== target.location;

    useEffect(() => {
        onPendingChange(isPending);
    }, [isPending, onPendingChange]);

    useEffect(() => {
        if (state.success) {
            onSuccess();
        }
    }, [state.success, onSuccess]);

    function handleTypeChange(value: string) {
        const validation = targetTypeSchema.safeParse(value);

        if (!validation.success) return;

        if (validation.data !== type) {
            setType(validation.data);

            setLocation(
                validation.data === target.type
                    ? target.location
                    : ""
            );
        }
    }

    const inputClassName = `
        w-full rounded-lg
        border border-slate-300
        bg-white px-3 py-2.5
        text-sm text-slate-900
        outline-none
        placeholder:text-slate-400
        focus:border-blue-500
        focus:ring-2 focus:ring-blue-100
        disabled:bg-slate-50
        disabled:opacity-60
    `;

    const labelClassName = `
        block text-sm font-medium text-slate-700
    `;

    return (
        <form action={formAction}>

            <input
                type="hidden"
                name="id"
                value={target.id}
            />

            <div className="space-y-5 px-6 py-5">

                {/* GENERAL ERROR */}

                {state.error && (
                    <div
                        role="alert"
                        className="
                            rounded-lg border border-red-200
                            bg-red-50 px-4 py-3
                            text-sm text-red-700
                        "
                    >
                        {state.error}
                    </div>
                )}

                {/* PROJECT - READ ONLY */}

                <div className="space-y-2">
                    <label
                        htmlFor={`edit-project-${target.id}`}
                        className={labelClassName}
                    >
                        Project
                    </label>

                    <input
                        id={`edit-project-${target.id}`}
                        value={projectName}
                        readOnly
                        className="
                            w-full rounded-lg
                            border border-slate-200
                            bg-slate-100 px-3 py-2.5
                            text-sm text-slate-500
                        "
                    />

                    <p className="text-xs text-slate-500">
                        The associated project cannot be changed.
                    </p>
                </div>

                {/* TARGET NAME */}

                <div className="space-y-2">
                    <label
                        htmlFor={`edit-name-${target.id}`}
                        className={labelClassName}
                    >
                        Target Name
                        <span className="ml-1 text-red-500">*</span>
                    </label>

                    <input
                        id={`edit-name-${target.id}`}
                        name="name"
                        value={name}
                        onChange={(event) =>
                            setName(event.target.value)
                        }
                        required
                        maxLength={150}
                        disabled={isPending}
                        aria-invalid={
                            !!state.fieldErrors?.name
                        }
                        className={inputClassName}
                    />

                    {state.fieldErrors?.name && (
                        <p className="text-xs text-red-600">
                            {state.fieldErrors.name[0]}
                        </p>
                    )}
                </div>

                {/* TARGET TYPE */}

                <div className="space-y-2">
                    <label
                        htmlFor={`edit-type-${target.id}`}
                        className={labelClassName}
                    >
                        Target Type
                    </label>

                    <select
                        id={`edit-type-${target.id}`}
                        name="type"
                        value={type}
                        onChange={(event) =>
                            handleTypeChange(event.target.value)
                        }
                        disabled={isPending}
                        aria-invalid={
                            !!state.fieldErrors?.type
                        }
                        className={inputClassName}
                    >
                        {targetTypeSchema.options.map(
                            (targetType) => (
                                <option
                                    key={targetType}
                                    value={targetType}
                                >
                                    {
                                        targetTypeConfig[
                                            targetType
                                        ].label
                                    }
                                </option>
                            )
                        )}
                    </select>

                    {state.fieldErrors?.type && (
                        <p className="text-xs text-red-600">
                            {state.fieldErrors.type[0]}
                        </p>
                    )}
                </div>

                {/* DYNAMIC LOCATION */}

                <div className="space-y-2">
                    <label
                        htmlFor={`edit-location-${target.id}`}
                        className={labelClassName}
                    >
                        {config.locationLabel}
                        <span className="ml-1 text-red-500">*</span>
                    </label>

                    <input
                        id={`edit-location-${target.id}`}
                        name="location"
                        value={location}
                        onChange={(event) =>
                            setLocation(event.target.value)
                        }
                        placeholder={config.placeholder}
                        required
                        maxLength={2048}
                        disabled={isPending}
                        autoComplete="off"
                        spellCheck={false}
                        aria-invalid={
                            !!state.fieldErrors?.location
                        }
                        className={`
                            ${inputClassName}
                            font-mono
                        `}
                    />

                    <p className="
                        text-xs leading-relaxed
                        text-slate-500
                    ">
                        {config.description}
                    </p>

                    {state.fieldErrors?.location && (
                        <p className="text-xs text-red-600">
                            {state.fieldErrors.location[0]}
                        </p>
                    )}
                </div>

                {/* UNSUPPORTED TARGET NOTICE */}

                {!config.scanningSupported && (
                    <div className="
                        rounded-lg border border-amber-200
                        bg-amber-50 p-3
                        text-xs leading-relaxed
                        text-amber-800
                    ">
                        Scan execution is not yet supported
                        for this target type.
                    </div>
                )}

                {/* LOCATION CHANGE WARNING */}

                {hasLocationChanges && (
                    <div className="
                        rounded-lg border border-amber-200
                        bg-amber-50 p-3
                        text-xs leading-relaxed
                        text-amber-800
                    ">
                        Changing the target type or location
                        may affect how previous scan history
                        is interpreted. Consider creating a
                        new target if you are scanning a
                        different application.
                    </div>
                )}

                {/* ACTIVE STATUS */}

                <label className="
                    flex cursor-pointer items-start gap-3
                    rounded-lg border border-slate-200
                    bg-slate-50 p-4
                ">
                    <input
                        name="isActive"
                        type="checkbox"
                        checked={isActive}
                        onChange={(event) =>
                            setIsActive(event.target.checked)
                        }
                        disabled={isPending}
                        className="
                            mt-0.5 h-4 w-4
                            accent-blue-600
                        "
                    />

                    <div>
                        <p className="
                            text-sm font-medium text-slate-700
                        ">
                            Active Target
                        </p>

                        <p className="
                            mt-1 text-xs leading-relaxed
                            text-slate-500
                        ">
                            Inactive targets cannot receive
                            new scan requests. Existing scan
                            history will be retained.
                        </p>
                    </div>
                </label>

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
                    disabled={isPending || !hasChanges}
                    className="
                        inline-flex items-center
                        justify-center gap-2
                        rounded-lg bg-blue-600
                        px-4 py-2.5
                        text-sm font-medium text-white
                        hover:bg-blue-700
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
                        ? "Saving..."
                        : "Save Changes"}
                </button>
            </div>
        </form>
    );
}

/* ==========================================
   EDIT SCAN TARGET MODAL
========================================== */

export default function EditScanTargetModal({
    target,
    projectName,
}: EditScanTargetModalProps) {

    const dialogRef = useRef<HTMLDialogElement>(null);

    const [formKey, setFormKey] = useState(0);
    const [isPending, setIsPending] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    function openModal() {
        setSuccessMessage("");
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
        setSuccessMessage(
            "Scan target updated successfully."
        );
    }, []);

    return (
        <>
            <button
                type="button"
                onClick={openModal}
                className="
                    rounded-lg border border-slate-300
                    bg-white px-3 py-2
                    text-sm font-medium text-slate-700
                    hover:bg-slate-100
                "
            >
                Edit
            </button>

            {/* SUCCESS NOTIFICATION */}

            {successMessage && (
                <div
                    role="status"
                    className="
                        fixed bottom-6 right-6 z-50
                        flex items-center gap-4
                        rounded-xl border border-emerald-200
                        bg-emerald-50 px-5 py-4
                        text-sm font-medium text-emerald-800
                        shadow-lg
                    "
                >
                    {successMessage}

                    <button
                        type="button"
                        aria-label="Dismiss notification"
                        onClick={() => setSuccessMessage("")}
                        className="text-lg"
                    >
                        ×
                    </button>
                </div>
            )}

            <dialog
                ref={dialogRef}
                aria-labelledby={`edit-target-title-${target.id}`}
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
                    max-w-xl max-h-[90dvh]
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
                            id={`edit-target-title-${target.id}`}
                            className="text-lg font-semibold"
                        >
                            Edit Scan Target
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Update your registered scan target.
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

                <EditScanTargetForm
                    key={formKey}
                    target={target}
                    projectName={projectName}
                    onClose={closeModal}
                    onSuccess={handleSuccess}
                    onPendingChange={setIsPending}
                />
            </dialog>
        </>
    );
}