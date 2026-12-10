"use client";

import {
    useEffect,
    useState,
    type ReactNode,
} from "react";

import Sidebar from "./Sidebar";
import Header from "./Header";

interface AppShellProps {
    children: ReactNode;
}

export default function AppShell({
    children,
}: AppShellProps) {

    const [collapsed, setCollapsed] = useState(false);

    const [mobileOpen, setMobileOpen] = useState(false);

    /* ==========================================
       CLOSE MOBILE NAVIGATION ON ESCAPE
    ========================================== */

    useEffect(() => {

        if (!mobileOpen) return;

        function handleKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                setMobileOpen(false);
            }
        }

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };

    }, [mobileOpen]);

    /* ==========================================
       RESET MOBILE MENU ON DESKTOP
    ========================================== */

    useEffect(() => {

        const mediaQuery = window.matchMedia(
            "(min-width: 1024px)"
        );

        function handleResize() {
            if (mediaQuery.matches) {
                setMobileOpen(false);
            }
        }

        mediaQuery.addEventListener(
            "change",
            handleResize
        );

        return () => {
            mediaQuery.removeEventListener(
                "change",
                handleResize
            );
        };

    }, []);

    return (
        <div className="
            flex min-h-dvh
            bg-slate-50 text-slate-900
        ">
            <Sidebar
                collapsed={collapsed}
                mobileOpen={mobileOpen}
                onMobileClose={() => setMobileOpen(false)}
            />

            <div className="
                flex min-w-0 flex-1 flex-col
            ">
                <Header
                    collapsed={collapsed}
                    mobileOpen={mobileOpen}
                    onToggleSidebar={() =>
                        setCollapsed((previous) => !previous)
                    }
                    onToggleMobile={() =>
                        setMobileOpen((previous) => !previous)
                    }
                />

                <div className="min-w-0 flex-1">
                    {children}
                </div>
            </div>
        </div>
    );
}