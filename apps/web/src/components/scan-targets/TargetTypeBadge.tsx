import type { TargetType } from "@repo/shared";

interface TargetTypeBadgeProps {
    type: TargetType;
}

const targetTypeConfig: Record<
    TargetType,
    {
        label: string;
        className: string;
    }
> = {
    LOCAL_DIRECTORY: {
        label: "Local Directory",
        className:
            "bg-blue-50 text-blue-700 ring-blue-200",
    },

    GIT_REPOSITORY: {
        label: "Git Repository",
        className:
            "bg-violet-50 text-violet-700 ring-violet-200",
    },

    WEB_APPLICATION: {
        label: "Web Application",
        className:
            "bg-cyan-50 text-cyan-700 ring-cyan-200",
    },
};

export default function TargetTypeBadge({
    type,
}: TargetTypeBadgeProps) {

    const config = targetTypeConfig[type];

    return (
        <span
            className={`
                inline-flex items-center
                whitespace-nowrap rounded-md
                px-2.5 py-1
                text-xs font-medium
                ring-1 ring-inset
                ${config.className}
            `}
        >
            {config.label}
        </span>
    );
}