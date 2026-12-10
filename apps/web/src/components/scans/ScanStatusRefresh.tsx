"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

interface ScanStatusRefreshProps {
    status: string;
}

const ACTIVE_STATUSES = new Set([
    "PENDING",
    "QUEUED",
    "RUNNING",
]);

export default function ScanStatusRefresh({
    status,
}: ScanStatusRefreshProps) {
    const router = useRouter();

    useEffect(() => {
        if (!ACTIVE_STATUSES.has(status)) {
            return;
        }

        const interval = setInterval(() => {
            router.refresh();
        }, 3000);

        return () => clearInterval(interval);
    }, [router, status]);

    return null;
}