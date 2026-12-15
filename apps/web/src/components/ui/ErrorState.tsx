import type { ReactNode } from "react";

type ErrorStateProps = {
    title: string;
    description: string;
    children?: ReactNode;
    footer?: ReactNode;
};

export default function ErrorState({
    title,
    description,
    children,
    footer,
}: ErrorStateProps) {
    return (
        <section
            role="alert"
            className="
                flex min-h-[360px] w-full
                flex-col items-center justify-center
                rounded-xl border border-slate-200
                bg-white px-6 py-12
                text-center shadow-sm
            "
        >
            {/* ERROR ICON */}
            <div className="
                flex h-16 w-16 items-center
                justify-center rounded-2xl
                bg-red-50 text-red-600
            ">
                <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                >
                    <rect
                        x="3"
                        y="3"
                        width="18"
                        height="8"
                        rx="2"
                    />

                    <rect
                        x="3"
                        y="13"
                        width="18"
                        height="8"
                        rx="2"
                    />

                    <path d="M7 7h.01M7 17h.01" />

                    <path d="m15 15 4 4m0-4-4 4" />
                </svg>
            </div>

            {/* ERROR MESSAGE */}
            <h2 className="
                mt-5 text-xl font-semibold
                tracking-tight text-slate-900
            ">
                {title}
            </h2>

            <p className="
                mt-2 max-w-md text-sm
                leading-relaxed text-slate-500
            ">
                {description}
            </p>

            {/* RECOVERY ACTIONS */}
            {children && (
                <div className="
                    mt-6 flex flex-wrap
                    items-center justify-center gap-3
                ">
                    {children}
                </div>
            )}

            {/* ADDITIONAL INFORMATION */}
            {footer && (
                <div className="
                    mt-6 max-w-md
                    border-t border-slate-100
                    pt-4 text-xs leading-relaxed
                    text-slate-400
                ">
                    {footer}
                </div>
            )}
        </section>
    );
}