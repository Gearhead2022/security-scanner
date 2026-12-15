type SkeletonProps = {
    className?: string;
};

export default function Skeleton({
    className = "",
}: SkeletonProps) {
    return (
        <div
            aria-hidden="true"
            className={`
                rounded-md bg-slate-200
                motion-safe:animate-pulse
                ${className}
            `}
        />
    );
}