import type { ReactNode } from "react";

type DashboardPanelProps = {
    title: string;
    description?: string;
    action?: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
};

export default function DashboardPanel({
    title,
    description,
    action,
    children,
    footer,
}: DashboardPanelProps) {
    return (
        <section className="
            flex h-full min-w-0 flex-col
            overflow-hidden rounded-xl
            border border-slate-200
            bg-white shadow-sm
        ">
            {/* HEADER */}
            <div className="
                flex items-start justify-between gap-4
                border-b border-slate-100
                px-5 py-4
            ">
                <div className="min-w-0">
                    <h2 className="font-semibold text-slate-900">
                        {title}
                    </h2>

                    {description && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                            {description}
                        </p>
                    )}
                </div>

                {action && (
                    <div className="shrink-0">
                        {action}
                    </div>
                )}
            </div>

            {/* CONTENT */}
            <div className="min-w-0 flex-1 p-5">
                {children}
            </div>

            {/* FOOTER */}
            {footer && (
                <div className="
                    border-t border-slate-100
                    px-5 py-4
                ">
                    {footer}
                </div>
            )}
        </section>
    );
}