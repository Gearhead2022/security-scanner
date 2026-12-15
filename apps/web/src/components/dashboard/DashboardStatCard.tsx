import type { ReactNode } from "react";

type StatCardTone =
    | "blue"
    | "indigo"
    | "emerald"
    | "amber"
    | "red"
    | "teal";

type DashboardStatCardProps = {
    title: string;
    value: number | string;
    description: string;
    icon: ReactNode;
    tone?: StatCardTone;
    children?: ReactNode;
};

const toneClasses: Record<StatCardTone, string> = {
    blue: "bg-blue-50 text-blue-600",
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
    teal: "bg-teal-50 text-teal-600",
};

export default function DashboardStatCard({
    title,
    value,
    description,
    icon,
    tone = "blue",
    children,
}: DashboardStatCardProps) {
    return (
        <article className="
            min-w-0
            rounded-xl
            border border-slate-200
            bg-white
            p-5
            shadow-sm
            transition-shadow
            hover:shadow-md
        ">
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-medium text-slate-500">
                    {title}
                </h2>

                <div
                    aria-hidden="true"
                    className={`
                        flex h-11 w-11 shrink-0
                        items-center justify-center
                        rounded-xl
                        ${toneClasses[tone]}
                    `}
                >
                    {icon}
                </div>
            </div>

            <div className="mt-3">
                <p className="
                    text-3xl
                    font-bold
                    tracking-tight
                    tabular-nums
                    text-slate-900
                ">
                    {typeof value === "number"
                        ? value.toLocaleString("en-US")
                        : value}
                </p>
            </div>

            {children && (
                <div className="mt-3">
                    {children}
                </div>
            )}

            <p className="mt-2 text-xs leading-relaxed text-slate-500">
                {description}
            </p>
        </article>
    );
}