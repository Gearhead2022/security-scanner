"use client";

import {
    useActionState,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    createProjectAction,
    type ProjectActionState,
} from "@/app/projects/actions";

/* ==========================================
   INITIAL STATE
========================================== */

const initialState: ProjectActionState = {
    success: false,
    error: null,
};

/* ==========================================
   CREATE PROJECT FORM
========================================== */

interface CreateProjectFormProps {
    onSuccess: () => void;
    onClose: () => void;
    onPendingChange: (pending: boolean) => void;
}

function CreateProjectForm({
    onSuccess,
    onClose,
    onPendingChange,
}: CreateProjectFormProps) {

    const [state, formAction, isPending] = useActionState(
        createProjectAction,
        initialState
    );

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");

    useEffect(() => {
        onPendingChange(isPending);
    }, [isPending, onPendingChange]);

    useEffect(() => {
        if (state.success) {
            onSuccess();
        }
    }, [state.success, onSuccess]);

    const inputClassName = `
        w-full
        rounded-lg
        border border-slate-300
        bg-white
        px-3 py-2.5
        text-sm text-slate-900
        outline-none
        transition-colors
        placeholder:text-slate-400
        focus:border-blue-500
        focus:ring-2 focus:ring-blue-100
        disabled:bg-slate-50
        disabled:opacity-60
    `;

    return (
        <form action={formAction}>

            {/* FORM CONTENT */}

            <div className="space-y-5 px-6 py-5">

                {/* GENERAL ERROR */}

                {state.error && (
                    <div
                        role="alert"
                        className="
                            rounded-lg
                            border border-red-200
                            bg-red-50
                            px-4 py-3
                            text-sm text-red-700
                        "
                    >
                        {state.error}
                    </div>
                )}

                {/* PROJECT NAME */}

                <div className="space-y-2">
                    <label
                        htmlFor="project-name"
                        className="block text-sm font-medium text-slate-700"
                    >
                        Project Name
                        <span className="ml-1 text-red-500">*</span>
                    </label>

                    <input
                        id="project-name"
                        name="name"
                        type="text"
                        value={name}
                        onChange={(event) =>
                            setName(event.target.value)
                        }
                        placeholder="Enter project name"
                        maxLength={150}
                        required
                        autoFocus
                        disabled={isPending}
                        aria-invalid={!!state.fieldErrors?.name}
                        aria-describedby={
                            state.fieldErrors?.name
                                ? "project-name-error"
                                : undefined
                        }
                        className={`
                            ${inputClassName}
                            ${state.fieldErrors?.name
                                ? "border-red-400"
                                : ""}
                        `}
                    />

                    {state.fieldErrors?.name && (
                        <p
                            id="project-name-error"
                            className="text-xs text-red-600"
                        >
                            {state.fieldErrors.name[0]}
                        </p>
                    )}
                </div>

                {/* DESCRIPTION */}

                <div className="space-y-2">
                    <label
                        htmlFor="project-description"
                        className="block text-sm font-medium text-slate-700"
                    >
                        Description
                        <span className="ml-2 text-xs font-normal text-slate-400">
                            Optional
                        </span>
                    </label>

                    <textarea
                        id="project-description"
                        name="description"
                        value={description}
                        onChange={(event) =>
                            setDescription(event.target.value)
                        }
                        placeholder="Describe the purpose of this project..."
                        rows={4}
                        maxLength={5000}
                        disabled={isPending}
                        aria-invalid={
                            !!state.fieldErrors?.description
                        }
                        aria-describedby={
                            state.fieldErrors?.description
                                ? "project-description-error"
                                : undefined
                        }
                        className={`
                            ${inputClassName}
                            resize-y
                            ${state.fieldErrors?.description
                                ? "border-red-400"
                                : ""}
                        `}
                    />

                    <div className="flex justify-between gap-2">
                        <div>
                            {state.fieldErrors?.description && (
                                <p
                                    id="project-description-error"
                                    className="text-xs text-red-600"
                                >
                                    {state.fieldErrors.description[0]}
                                </p>
                            )}
                        </div>

                        <span className="text-xs text-slate-400">
                            {description.length}/5000
                        </span>
                    </div>
                </div>
            </div>

            {/* FOOTER */}

            <div className="
                flex items-center justify-end gap-3
                border-t border-slate-200
                bg-slate-50
                px-6 py-4
            ">
                <button
                    type="button"
                    onClick={onClose}
                    disabled={isPending}
                    className="
                        rounded-lg
                        border border-slate-300
                        bg-white
                        px-4 py-2.5
                        text-sm font-medium text-slate-700
                        hover:bg-slate-100
                        disabled:cursor-not-allowed
                        disabled:opacity-50
                    "
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    disabled={isPending}
                    className="
                        inline-flex items-center justify-center gap-2
                        rounded-lg
                        bg-blue-600
                        px-4 py-2.5
                        text-sm font-medium text-white
                        hover:bg-blue-700
                        disabled:cursor-not-allowed
                        disabled:opacity-60
                    "
                >
                    {isPending && (
                        <span className="
                            h-4 w-4
                            animate-spin
                            rounded-full
                            border-2 border-white/30
                            border-t-white
                        " />
                    )}

                    {isPending
                        ? "Creating..."
                        : "Create Project"}
                </button>
            </div>
        </form>
    );
}

/* ==========================================
   CREATE PROJECT MODAL
========================================== */

export default function CreateProjectModal() {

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

    function handleSuccess() {
        setIsPending(false);
        dialogRef.current?.close();
        setSuccessMessage("Project created successfully.");
    }

    return (
        <>
            {/* OPEN MODAL BUTTON */}

            <button
                type="button"
                onClick={openModal}
                className="
                    inline-flex items-center justify-center gap-2
                    rounded-lg
                    bg-blue-600
                    px-4 py-2.5
                    text-sm font-medium text-white
                    transition-colors
                    hover:bg-blue-700
                "
            >
                <span className="text-lg leading-none">+</span>
                New Project
            </button>

            {/* SUCCESS MESSAGE */}

            {successMessage && (
                <div
                    role="status"
                    className="
                        fixed bottom-6 right-6 z-50
                        flex items-center gap-4
                        rounded-xl
                        border border-emerald-200
                        bg-emerald-50
                        px-5 py-4
                        text-sm font-medium text-emerald-800
                        shadow-lg
                    "
                >
                    {successMessage}

                    <button
                        type="button"
                        aria-label="Dismiss notification"
                        onClick={() => setSuccessMessage("")}
                        className="text-lg text-emerald-700"
                    >
                        ×
                    </button>
                </div>
            )}

            {/* DIALOG */}

            <dialog
                ref={dialogRef}
                aria-labelledby="create-project-title"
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
                    max-w-lg
                    max-h-[90dvh]
                    overflow-y-auto
                    rounded-2xl
                    border border-slate-200
                    bg-white
                    p-0
                    text-left text-slate-900
                    shadow-2xl
                    backdrop:bg-slate-950/60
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
                            id="create-project-title"
                            className="text-lg font-semibold text-slate-900"
                        >
                            Create Project
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Organize your security scanning targets
                            under a new project.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={closeModal}
                        disabled={isPending}
                        aria-label="Close modal"
                        className="
                            rounded-lg
                            px-2 py-1
                            text-xl text-slate-400
                            hover:bg-slate-100
                            hover:text-slate-700
                            disabled:opacity-50
                        "
                    >
                        ×
                    </button>
                </div>

                <CreateProjectForm
                    key={formKey}
                    onSuccess={handleSuccess}
                    onClose={closeModal}
                    onPendingChange={setIsPending}
                />
            </dialog>
        </>
    );
}