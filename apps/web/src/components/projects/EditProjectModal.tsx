"use client";

import {
    useActionState,
    useEffect,
    useRef,
    useState,
} from "react";

import type { Project } from "@/lib/api/projects";

import {
    updateProjectAction,
    type ProjectActionState,
} from "@/app/projects/actions";

interface EditProjectModalProps {
    project: Project;
}

interface EditProjectFormProps {
    project: Project;
    onSuccess: () => void;
    onClose: () => void;
    onPendingChange: (pending: boolean) => void;
}

const initialState: ProjectActionState = {
    success: false,
    error: null,
};

/* ==========================================
   EDIT PROJECT FORM
========================================== */

function EditProjectForm({
    project,
    onSuccess,
    onClose,
    onPendingChange,
}: EditProjectFormProps) {

    const [state, formAction, isPending] = useActionState(
        updateProjectAction,
        initialState
    );

    const [name, setName] = useState(project.name);

    const [description, setDescription] = useState(
        project.description ?? ""
    );

    const hasChanges =
        name.trim() !== project.name ||
        description.trim() !== (project.description ?? "");

    useEffect(() => {
        onPendingChange(isPending);
    }, [isPending, onPendingChange]);

    useEffect(() => {
        if (state.success) {
            onSuccess();
        }
    }, [state.success, onSuccess]);

    const inputClassName = `
        w-full rounded-lg
        border border-slate-300
        bg-white px-3 py-2.5
        text-sm text-slate-900
        outline-none
        focus:border-blue-500
        focus:ring-2 focus:ring-blue-100
        disabled:bg-slate-50
        disabled:opacity-60
    `;

    return (
        <form action={formAction}>

            <input
                type="hidden"
                name="id"
                value={project.id}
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

                {/* PROJECT NAME */}

                <div className="space-y-2">
                    <label
                        htmlFor={`edit-name-${project.id}`}
                        className="block text-sm font-medium text-slate-700"
                    >
                        Project Name
                        <span className="ml-1 text-red-500">*</span>
                    </label>

                    <input
                        id={`edit-name-${project.id}`}
                        name="name"
                        value={name}
                        onChange={(event) =>
                            setName(event.target.value)
                        }
                        required
                        maxLength={150}
                        disabled={isPending}
                        aria-invalid={!!state.fieldErrors?.name}
                        className={`
                            ${inputClassName}
                            ${state.fieldErrors?.name
                                ? "border-red-400"
                                : ""}
                        `}
                    />

                    {state.fieldErrors?.name && (
                        <p className="text-xs text-red-600">
                            {state.fieldErrors.name[0]}
                        </p>
                    )}
                </div>

                {/* DESCRIPTION */}

                <div className="space-y-2">
                    <label
                        htmlFor={`edit-description-${project.id}`}
                        className="block text-sm font-medium text-slate-700"
                    >
                        Description
                    </label>

                    <textarea
                        id={`edit-description-${project.id}`}
                        name="description"
                        value={description}
                        onChange={(event) =>
                            setDescription(event.target.value)
                        }
                        rows={4}
                        maxLength={5000}
                        disabled={isPending}
                        aria-invalid={
                            !!state.fieldErrors?.description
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
                                <p className="text-xs text-red-600">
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
                        inline-flex items-center justify-center gap-2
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
                            h-4 w-4 animate-spin rounded-full
                            border-2 border-white/30 border-t-white
                        " />
                    )}

                    {isPending ? "Saving..." : "Save Changes"}
                </button>
            </div>
        </form>
    );
}

/* ==========================================
   EDIT PROJECT MODAL
========================================== */

export default function EditProjectModal({
    project,
}: EditProjectModalProps) {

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
        setSuccessMessage("Project updated successfully.");
    }

    return (
        <>
            <button
                type="button"
                onClick={openModal}
                className="
                    rounded-lg border border-slate-300
                    bg-white px-3 py-2
                    text-sm font-medium text-slate-700
                    transition-colors
                    hover:bg-slate-100
                "
            >
                Edit
            </button>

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
                aria-labelledby={`edit-project-title-${project.id}`}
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
                    max-w-lg max-h-[90dvh]
                    overflow-y-auto rounded-2xl
                    border border-slate-200
                    bg-white p-0
                    text-left text-slate-900
                    shadow-2xl backdrop:bg-slate-950/60
                "
            >
                <div className="
                    flex items-start justify-between gap-4
                    border-b border-slate-200 px-6 py-5
                ">
                    <div>
                        <h2
                            id={`edit-project-title-${project.id}`}
                            className="text-lg font-semibold"
                        >
                            Edit Project
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Update your project information.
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

                <EditProjectForm
                    key={formKey}
                    project={project}
                    onSuccess={handleSuccess}
                    onClose={closeModal}
                    onPendingChange={setIsPending}
                />
            </dialog>
        </>
    );
}