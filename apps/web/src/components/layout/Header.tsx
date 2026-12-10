"use client";

import { usePathname } from "next/navigation";

import { getNavigationTitle } from "./navigation";

interface HeaderProps {
    collapsed: boolean;
    mobileOpen: boolean;
    onToggleSidebar: () => void;
    onToggleMobile: () => void;
}

export default function Header({
    collapsed,
    mobileOpen,
    onToggleSidebar,
    onToggleMobile,
}: HeaderProps) {

    const pathname = usePathname();

    const title = getNavigationTitle(pathname);

    const buttonClassName = `
        h-9 w-9 shrink-0
        items-center justify-center
        rounded-lg
        text-slate-500
        transition-colors
        hover:bg-slate-100
        hover:text-slate-900
    `;

    return (
        <header className="
            sticky top-0 z-30
            flex h-16 shrink-0
            items-center justify-between
            gap-4 border-b border-slate-200
            bg-white px-4 sm:px-6
        ">
            <div className="flex min-w-0 items-center gap-3">

                {/* MOBILE TOGGLE */}

                <button
                    type="button"
                    onClick={onToggleMobile}
                    aria-label="Toggle mobile navigation"
                    aria-expanded={mobileOpen}
                    aria-controls="application-sidebar"
                    className={`
                        ${buttonClassName}
                        inline-flex lg:hidden
                    `}
                >
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        className="h-5 w-5"
                        aria-hidden="true"
                    >
                        <path d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                </button>

                {/* DESKTOP TOGGLE */}

                <button
                    type="button"
                    onClick={onToggleSidebar}
                    aria-label={
                        collapsed
                            ? "Expand sidebar"
                            : "Collapse sidebar"
                    }
                    aria-expanded={!collapsed}
                    aria-controls="application-sidebar"
                    className={`
                        ${buttonClassName}
                        hidden lg:inline-flex
                    `}
                >
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-5 w-5"
                        aria-hidden="true"
                    >
                        <rect
                            x="3"
                            y="4"
                            width="18"
                            height="16"
                            rx="2"
                        />

                        <path d="M9 4v16" />
                    </svg>
                </button>

                <div className="
                    hidden h-6 w-px
                    bg-slate-200 sm:block
                " />

                {/* CURRENT PAGE */}

                <p className="
                    truncate text-sm font-semibold
                    text-slate-800
                ">
                    {title}
                </p>
            </div>

            {/* ENVIRONMENT INDICATOR */}

            <div className="
                flex shrink-0 items-center gap-2
                rounded-lg border border-slate-200
                bg-slate-50 px-3 py-1.5
            ">
                <span className="
                    h-2 w-2 rounded-full
                    bg-emerald-500
                " />

                <span className="
                    text-xs font-medium
                    text-slate-600
                ">
                    Local Mode
                </span>
            </div>
        </header>
    );
}