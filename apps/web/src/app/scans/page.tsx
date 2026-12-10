import Link from "next/link";
import { getScanJobs } from "@/lib/api/scan-jobs";
import { getScanTargets } from "@/lib/api/scan-targets";
import RunScanForm from "@/components/scans/RunScanForm";

export default async function ScansPage() {
    const [jobs, targets] = await Promise.all([
        getScanJobs(),
        getScanTargets(),
    ]);

    const availableTargets = targets.filter(
        (target) =>
            target.isActive &&
            (
                target.type === "LOCAL_DIRECTORY" ||
                target.type === "WEB_APPLICATION"
            )
    );

    return (
        <main className="min-h-screen bg-slate-50 p-8">
            <div className="mx-auto space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold text-slate-900">
                        Scan History
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        View security scans and their execution status.
                    </p>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <RunScanForm targets={availableTargets} />

                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-100 text-slate-600">
                            <tr>
                                <th className="px-5 py-4">Scan ID</th>
                                <th className="px-5 py-4">Status</th>
                                <th className="px-5 py-4">Requested</th>
                                <th className="px-5 py-4">Finished</th>
                                <th className="px-5 py-4">Action</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {jobs.map((job) => (
                                <tr key={job.id} className="hover:bg-slate-50">
                                    <td className="px-5 py-4 font-mono text-xs text-slate-700">
                                        {job.id.slice(0, 8)}...
                                    </td>

                                    <td className="px-5 py-4">
                                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                                            {job.status}
                                        </span>
                                    </td>

                                    <td className="px-5 py-4 text-slate-600">
                                        {new Date(job.requestedAt).toLocaleString()}
                                    </td>

                                    <td className="px-5 py-4 text-slate-600">
                                        {job.finishedAt
                                            ? new Date(job.finishedAt).toLocaleString()
                                            : "—"}
                                    </td>

                                    <td className="px-5 py-4">
                                        <Link
                                            href={`/scans/${job.id}`}
                                            className="font-medium text-blue-600 hover:underline"
                                        >
                                            View Details
                                        </Link>
                                    </td>
                                </tr>
                            ))}

                            {jobs.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-5 py-12 text-center text-slate-500"
                                    >
                                        No scan jobs found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </main>
    );
}