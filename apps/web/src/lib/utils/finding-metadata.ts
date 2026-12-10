import type { Finding } from "@/lib/api/scan-jobs";

export interface MetadataField {
    label: string;
    value: string;
}

export interface FindingMetadata {
    title: string;
    fields: MetadataField[];
}

interface MetadataDefinition {
    title: string;
    fields: {
        key: string;
        label: string;
    }[];
}

/* ==========================================
   SCANNER METADATA DEFINITIONS
========================================== */

const metadataDefinitions: Record<string, MetadataDefinition> = {
    GITLEAKS: {
        title: "Secret Detection Information",
        fields: [
            { key: "commit", label: "Commit" },
            { key: "fingerprint", label: "Fingerprint" },
        ],
    },

    TRIVY: {
        title: "Dependency Vulnerability Information",
        fields: [
            { key: "packageName", label: "Package Name" },
            { key: "installedVersion", label: "Installed Version" },
            { key: "fixedVersion", label: "Fixed Version" },
            { key: "vulnerabilityId", label: "Vulnerability ID" },
            { key: "targetType", label: "Target Type" },
            { key: "primaryUrl", label: "Advisory URL" },
        ],
    },

    SEMGREP: {
        title: "Static Analysis Information",
        fields: [
            { key: "category", label: "Category" },
            { key: "technology", label: "Technology" },
            { key: "cwe", label: "CWE" },
            { key: "engine", label: "Analysis Engine" },
            { key: "originalSeverity", label: "Original Severity" },
            { key: "startColumn", label: "Start Column" },
            { key: "endLine", label: "End Line" },
            { key: "endColumn", label: "End Column" },
        ],
    },

    OSV_SCANNER: {
        title: "Dependency Vulnerability Information",
        fields: [
            { key: "packageName", label: "Package Name" },
            { key: "installedVersion", label: "Installed Version" },
            { key: "fixedVersions", label: "Fixed Versions" },
            { key: "vulnerabilityId", label: "Vulnerability ID" },
            { key: "aliases", label: "Aliases" },
            { key: "ecosystem", label: "Ecosystem" },
            { key: "cvssScore", label: "CVSS Score" },
            { key: "originalSeverity", label: "Original Severity" },
            { key: "cweIds", label: "CWE IDs" },
            { key: "sourceType", label: "Source Type" },
            { key: "purl", label: "Package URL" },
        ],
    },

    CLAMAV: {
        title: "Malware Detection Information",
        fields: [
            { key: "signature", label: "Malware Signature" },
            { key: "detectionType", label: "Detection Type" },
        ],
    },

    OWASP_ZAP: {
        title: "Web Security Information",
        fields: [
            { key: "site", label: "Affected Site" },
            { key: "pluginId", label: "Plugin ID" },
            { key: "alertRef", label: "Alert Reference" },
            { key: "riskDescription", label: "Risk Description" },
            { key: "confidence", label: "Confidence Code" },
            { key: "cweId", label: "CWE ID" },
            { key: "wascId", label: "WASC ID" },
            { key: "instanceCount", label: "Affected Instances" },
            { key: "reference", label: "References" },
        ],
    },
};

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
   FORMAT METADATA VALUE
========================================== */

function formatMetadataValue(
    value: unknown
): string | null {
    if (typeof value === "string") {
        return value.trim() || null;
    }

    if (typeof value === "number") {
        return Number.isFinite(value)
            ? String(value)
            : null;
    }

    if (typeof value === "boolean") {
        return value ? "Yes" : "No";
    }

    if (Array.isArray(value)) {
        const values = value
            .map((item) => {
                if (typeof item === "string") {
                    return item.trim();
                }

                if (
                    typeof item === "number" &&
                    Number.isFinite(item)
                ) {
                    return String(item);
                }

                return "";
            })
            .filter(Boolean);

        return values.length > 0
            ? [...new Set(values)].join(", ")
            : null;
    }

    return null;
}

/* ==========================================
   RESOLVE FINDING METADATA
========================================== */

export function getFindingMetadata(
    finding: Finding
): FindingMetadata | null {
    if (!isRecord(finding.metadata)) {
        return null;
    }

    const scanner = finding.scannerExecution.scanner;

    if (!Object.hasOwn(metadataDefinitions, scanner)) {
        return null;
    }

    const definition = metadataDefinitions[scanner];

    const metadata = finding.metadata;

    const fields: MetadataField[] = [];

    for (const field of definition.fields) {
        const value = formatMetadataValue(
            metadata[field.key]
        );

        if (value !== null) {
            fields.push({
                label: field.label,
                value,
            });
        }
    }

    if (fields.length === 0) {
        return null;
    }

    return {
        title: definition.title,
        fields,
    };
}