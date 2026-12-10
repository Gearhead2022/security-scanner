import type { Finding } from "@/lib/api/scan-jobs";

import { getFindingMetadata } from "@/lib/utils/finding-metadata";

interface FindingMetadataSectionProps {
    finding: Finding;
}

export default function FindingMetadataSection({
    finding,
}: FindingMetadataSectionProps) {
    const metadata = getFindingMetadata(finding);

    if (!metadata) {
        return null;
    }

    return (
        <section className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-900">
                {metadata.title}
            </h4>

            <dl className="
                grid
                gap-4
                rounded-xl
                border border-slate-200
                bg-slate-50
                p-4
                sm:grid-cols-2
            ">
                {metadata.fields.map((field) => (
                    <div
                        key={field.label}
                        className="min-w-0 space-y-1"
                    >
                        <dt className="
                            text-xs
                            font-medium
                            text-slate-500
                        ">
                            {field.label}
                        </dt>

                        <dd className="
                            whitespace-pre-wrap
                            break-words
                            text-sm
                            font-medium
                            text-slate-800
                        ">
                            {field.value}
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}