import type { Finding } from "@/lib/api/scan-jobs";

export interface FindingLocation {
    type: "FILE" | "URL" | "UNKNOWN";
    value: string | null;
    additionalCount: number;
}

/* ==========================================
   METADATA VALIDATION
========================================== */

function isRecord(
    value: unknown
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

/* ==========================================
   EXTRACT ZAP URLS
========================================== */

export function getZapUrls(metadata: unknown): string[] {
    if (!isRecord(metadata)) {
        return [];
    }

    if (!Array.isArray(metadata.instances)) {
        return [];
    }

    const urls = metadata.instances
        .filter(isRecord)
        .map((instance) => instance.uri)
        .filter(
            (uri): uri is string =>
                typeof uri === "string" &&
                uri.trim().length > 0
        );

    return [...new Set(urls)];
}

/* ==========================================
   RESOLVE FINDING LOCATION
========================================== */

export function getFindingLocation(
    finding: Finding
): FindingLocation {
    if (finding.filePath) {
        return {
            type: "FILE",
            value: finding.filePath,
            additionalCount: 0,
        };
    }

    if (
        finding.scannerExecution.scanner === "OWASP_ZAP"
    ) {
        const urls = getZapUrls(finding.metadata);

        if (urls.length > 0) {
            return {
                type: "URL",
                value: urls[0],
                additionalCount: urls.length - 1,
            };
        }
    }

    return {
        type: "UNKNOWN",
        value: null,
        additionalCount: 0,
    };
}