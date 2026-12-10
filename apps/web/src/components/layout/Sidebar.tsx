"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
    navigationItems,
    isNavigationActive,
} from "./navigation";

interface SidebarProps {
    collapsed: boolean;
    mobileOpen: boolean;
    onMobileClose: () => void;
}

export default function Sidebar({
    collapsed,
    mobileOpen,
    onMobileClose,
}: SidebarProps) {

    const pathname = usePathname();

    return (
        <>
            {/* MOBILE OVERLAY */}

            {mobileOpen && (
                <button
                    type="button"
                    aria-label="Close navigation"
                    onClick={onMobileClose}
                    className="
                        fixed inset-0 z-40
                        bg-slate-950/50
                        lg:hidden
                    "
                />
            )}

            {/* SIDEBAR */}

            <aside
                id="application-sidebar"
                className={`
                    fixed inset-y-0 left-0 z-50
                    flex w-64 flex-col
                    border-r border-slate-800
                    bg-slate-900 text-white
                    transition-all duration-200

                    lg:sticky lg:top-0
                    lg:h-dvh lg:shrink-0
                    lg:translate-x-0

                    ${mobileOpen
                        ? "translate-x-0 visible"
                        : "-translate-x-full invisible lg:visible"}

                    ${collapsed
                        ? "lg:w-20"
                        : "lg:w-64"}
                `}
            >
                {/* BRAND */}

                <div className="
                    flex h-16 shrink-0
                    items-center gap-3
                    border-b border-slate-800
                    px-5
                ">
                    <div className="
                        flex h-10 w-10 shrink-0
                        items-center justify-center
                        rounded-xl bg-blue-600
                    ">
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="h-6 w-6"
                            aria-hidden="true"
                        >
                            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11" />
                            <path d="m9 12 2 2 4-4" />
                        </svg>
                    </div>

                    <div className={`
                        min-w-0
                        ${collapsed ? "lg:hidden" : ""}
                    `}>
                        <p className="
                            truncate text-sm font-semibold
                            text-white
                        ">
                            Security Scanner
                        </p>

                        <p className="text-xs text-slate-400">
                            Local Workspace
                        </p>
                    </div>
                </div>

                {/* NAVIGATION */}

                <nav
                    aria-label="Main navigation"
                    className="flex-1 overflow-y-auto p-3"
                >
                    <p className={`
                        mb-3 px-3 pt-3
                        text-[10px] font-semibold
                        uppercase tracking-widest
                        text-slate-500
                        ${collapsed ? "lg:hidden" : ""}
                    `}>
                        Workspace
                    </p>

                    <div className="space-y-1">

                        {navigationItems.map((item) => {

                            const active = isNavigationActive(
                                pathname,
                                item.href
                            );

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={onMobileClose}
                                    title={item.label}
                                    aria-label={item.label}
                                    aria-current={
                                        active ? "page" : undefined
                                    }
                                    className={`
                                        flex min-h-11
                                        items-center gap-3
                                        rounded-lg px-3 py-2.5
                                        text-sm font-medium
                                        transition-colors

                                        ${active
                                            ? "bg-blue-600 text-white"
                                            : "text-slate-400 hover:bg-slate-800 hover:text-white"}

                                        ${collapsed
                                            ? "lg:justify-center lg:px-0"
                                            : ""}
                                    `}
                                >
                                    <NavigationIcon
                                        href={item.href}
                                    />

                                    <span className={`
                                        whitespace-nowrap
                                        ${collapsed
                                            ? "lg:hidden"
                                            : ""}
                                    `}>
                                        {item.label}
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                </nav>

                {/* FOOTER */}

                <div className="
                    shrink-0 border-t
                    border-slate-800 p-4
                ">
                    <div className={`
                        flex items-center gap-3
                        ${collapsed ? "lg:justify-center" : ""}
                    `}>
                        <span className="
                            h-2 w-2 shrink-0
                            rounded-full bg-emerald-500
                        " />

                        <div className={`
                            ${collapsed ? "lg:hidden" : ""}
                        `}>
                            <p className="
                                text-xs font-medium
                                text-slate-300
                            ">
                                Local Environment
                            </p>

                            <p className="
                                mt-0.5 text-[11px]
                                text-slate-500
                            ">
                                Security Scanner
                            </p>
                        </div>
                    </div>
                </div>
            </aside>
        </>
    );
}

/* ==========================================
   NAVIGATION ICONS
========================================== */

function NavigationIcon({
    href,
}: {
    href: string;
}) {

    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5 shrink-0"
            aria-hidden="true"
        >
            {href === "/" && (
                <>
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                    <rect x="14" y="14" width="7" height="7" rx="1" />
                </>
            )}

            {href === "/projects" && (
                <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
            )}

            {href === "/scan-targets" && (
                <>
                    <circle cx="12" cy="12" r="8" />
                    <circle cx="12" cy="12" r="3" />
                    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
                </>
            )}

            {href === "/scans" && (
                <>
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5M12 7v5l3 2" />
                </>
            )}
        </svg>
    );
}