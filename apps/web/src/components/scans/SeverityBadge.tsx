interface SeverityBadgeProps {
    severity: string;
}

const severityStyles: Record<string, string> = {
    CRITICAL:
        "bg-red-900 text-white ring-red-900",

    HIGH:
        "bg-red-100 text-red-700 ring-red-200",

    MEDIUM:
        "bg-amber-100 text-amber-800 ring-amber-200",

    LOW:
        "bg-blue-100 text-blue-700 ring-blue-200",

    INFO:
        "bg-slate-100 text-slate-600 ring-slate-200",

    UNKNOWN:
        "bg-gray-100 text-gray-600 ring-gray-200",
};

export default function SeverityBadge({
    severity,
}: SeverityBadgeProps) {
    const normalizedSeverity = severity
        .trim()
        .toUpperCase();

    const isKnownSeverity = Object.hasOwn(
        severityStyles,
        normalizedSeverity
    );

    const label = isKnownSeverity
        ? normalizedSeverity
        : "UNKNOWN";

    const style = severityStyles[label];

    return (
        <span
            className={`
                inline-flex
                min-w-[76px]
                items-center
                justify-center
                whitespace-nowrap
                rounded-md
                px-2.5
                py-1
                text-xs
                font-semibold
                ring-1
                ring-inset
                ${style}
            `}
        >
            {label}
        </span>
    );
}