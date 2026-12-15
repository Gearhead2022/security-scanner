// ==========================================
// DATE FORMATTER
// ==========================================

const scanDateFormatter = new Intl.DateTimeFormat("en-PH", {
    dateStyle: "medium",
    timeStyle: "medium",
    timeZone: "Asia/Manila",
});

// ==========================================
// FORMAT SCAN DATE
// ==========================================

export function formatScanDate(
    value: string | null
): string {
    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return scanDateFormatter.format(date);
}

// ==========================================
// FORMAT SCAN DURATION
// ==========================================

export function formatScanDuration(
    startedAt: string | null,
    finishedAt: string | null
): string {
    if (!startedAt || !finishedAt) {
        return "—";
    }

    const start = new Date(startedAt).getTime();
    const end = new Date(finishedAt).getTime();

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        end < start
    ) {
        return "—";
    }

    const durationMs = end - start;
    const totalSeconds = durationMs / 1000;

    if (totalSeconds < 60) {
        return `${totalSeconds.toFixed(2)}s`;
    }

    const wholeSeconds = Math.floor(totalSeconds);

    const hours = Math.floor(wholeSeconds / 3600);

    const minutes = Math.floor(
        (wholeSeconds % 3600) / 60
    );

    const seconds = wholeSeconds % 60;

    if (hours > 0) {
        return `${hours}h ${minutes}m ${seconds}s`;
    }

    return `${minutes}m ${seconds}s`;
}