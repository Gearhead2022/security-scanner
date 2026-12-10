"use client";

import {
    useActionState,
    useEffect,
    useRef,
    useState,
    useCallback,
} from "react";

import {
    targetTypeSchema,
    type TargetType,
} from "@repo/shared";

import type { Project } from "@/lib/api/projects";

import {
    createScanTargetAction,
    type ScanTargetActionState,
} from "@/app/scan-targets/actions";

import {
    targetTypeConfig,
} from "@/lib/utils/target-type-config";

/* ==========================================
   TYPES
========================================== */

interface CreateScanTargetModalProps {
    projects: Project[];
    defaultProjectId?: string;
}

interface CreateScanTargetFormProps {
    projects: Project[];
    defaultProjectId?: string;
    onClose: () => void;
    onSuccess: () => void;
    onPendingChange: (pending: boolean) => void;
}

const initialState: ScanTargetActionState = {
    success: false,
    error: null,
};

/* ==========================================
   CREATE SCAN TARGET FORM
========================================== */

function CreateScanTargetForm({
    projects,
    defaultProjectId,
    onClose,
    onSuccess,
    onPendingChange,
}: CreateScanTargetFormProps) {

    const [state, formAction, isPending] = useActionState(
        createScanTargetAction,
        initialState
    );

    const [projectId, setProjectId] = useState(
        defaultProjectId ??
        (projects.length === 1 ? projects[0].id : "")
    );

    const [name, setName] = useState("");

    const [type, setType] = useState<TargetType>(
        "LOCAL_DIRECTORY"
    );

    const [location, setLocation] = useState("");
    const [isActive, setIsActive] = useState(true);

    const config = targetTypeConfig[type];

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
            setLocation("");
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

                {/* PROJECT */}

                <div className="space-y-2">
                    <label
                        htmlFor="create-target-project"
                        className={labelClassName}
                    >
                        Project
                        <span className="ml-1 text-red-500">*</span>
                    </label>

                    <select
                        id="create-target-project"
                        name="projectId"
                        value={projectId}
                        onChange={(event) =>
                            setProjectId(event.target.value)
                        }
                        required
                        disabled={isPending}
                        aria-invalid={
                            !!state.fieldErrors?.projectId
                        }
                        className={inputClassName}
                    >
                        <option value="">
                            Select a project
                        </option>

                        {projects.map((project) => (
                            <option
                                key={project.id}
                                value={project.id}
                            >
                                {project.name}
                            </option>
                        ))}
                    </select>

                    {state.fieldErrors?.projectId && (
                        <p className="text-xs text-red-600">
                            {state.fieldErrors.projectId[0]}
                        </p>
                    )}
                </div>

                {/* TARGET NAME */}

                <div className="space-y-2">
                    <label
                        htmlFor="create-target-name"
                        className={labelClassName}
                    >
                        Target Name
                        <span className="ml-1 text-red-500">*</span>
                    </label>

                    <input
                        id="create-target-name"
                        name="name"
                        value={name}
                        onChange={(event) =>
                            setName(event.target.value)
                        }
                        placeholder="Enter scan target name"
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
                        htmlFor="create-target-type"
                        className={labelClassName}
                    >
                        Target Type
                        <span className="ml-1 text-red-500">*</span>
                    </label>

                    <select
                        id="create-target-type"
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
                        htmlFor="create-target-location"
                        className={labelClassName}
                    >
                        {config.locationLabel}
                        <span className="ml-1 text-red-500">*</span>
                    </label>

                    <input
                        id="create-target-location"
                        name="location"
                        type="text"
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
                        You can register this target now,
                        but scan execution will become available
                        in a future phase.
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
                            Allow scan requests for this target
                            when its type and location are supported.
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
                    disabled={isPending}
                    className="
                        inline-flex items-center
                        justify-center gap-2
                        rounded-lg bg-blue-600
                        px-4 py-2.5
                        text-sm font-medium text-white
                        hover:bg-blue-700
                        disabled:cursor-not-allowed
                        disabled:opacity-60
                    "
                >
                    {isPending && (
                        <span className="
                            h-4 w-4 animate-spin rounded-full
                            border-2 border-white/30
                            border-t-white
                        " />
                    )}

                    {isPending
                        ? "Creating..."
                        : "Create Scan Target"}
                </button>
            </div>
        </form>
    );
}

/* ==========================================
   CREATE SCAN TARGET MODAL
========================================== */

export default function CreateScanTargetModal({
    projects,
    defaultProjectId,
}: CreateScanTargetModalProps) {

    const dialogRef = useRef<HTMLDialogElement>(null);

    const [formKey, setFormKey] = useState(0);
    const [isPending, setIsPending] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    const hasProjects = projects.length > 0;

    function openModal() {
        if (!hasProjects) return;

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
        setSuccessMessage("Scan target created successfully.");
    }, []);

    return (
        <>
            <div className="space-y-2">

                <button
                    type="button"
                    onClick={openModal}
                    disabled={!hasProjects}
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
                    <span className="text-lg leading-none">
                        +
                    </span>

                    New Scan Target
                </button>

                {!hasProjects && (
                    <p className="text-xs text-slate-500">
                        Create a project first.
                    </p>
                )}
            </div>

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

            {/* DIALOG */}

            <dialog
                ref={dialogRef}
                aria-labelledby="create-scan-target-title"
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
                {/* HEADER */}

                <div className="
                    flex items-start justify-between gap-4
                    border-b border-slate-200
                    px-6 py-5
                ">
                    <div>
                        <h2
                            id="create-scan-target-title"
                            className="text-lg font-semibold"
                        >
                            Create Scan Target
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Register a new target for security scanning.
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

                <CreateScanTargetForm
                    key={formKey}
                    projects={projects}
                    defaultProjectId={defaultProjectId}
                    onClose={closeModal}
                    onSuccess={handleSuccess}
                    onPendingChange={setIsPending}
                />
            </dialog>
        </>
    );
}