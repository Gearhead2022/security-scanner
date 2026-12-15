import type { DashboardOverview } from "@repo/shared";

import DashboardPanel from "./DashboardPanel";
import ScannerExecutionCard from "./ScannerExecutionCard";

// ==========================================
// TYPES
// ==========================================

type ScannerOverviewProps = Pick<
    DashboardOverview,
    "scanners"
>;

// ==========================================
// SCANNER OVERVIEW
// ==========================================

export default function ScannerOverview({
    scanners,
}: ScannerOverviewProps) {
    const completedExecutions = scanners.filter(
        (scanner) =>
            scanner.latestExecution?.status === "COMPLETED"
    ).length;

    return (
        <DashboardPanel
            title="Scanner Overview"
            description="Latest recorded execution of each security scanner."
            action={
                <span className="
                    inline-flex rounded-lg
                    bg-slate-100 px-3 py-1.5
                    text-xs font-medium text-slate-600
                ">
                    {scanners.length} Scanners
                </span>
            }
            footer={
                <div className="
                    flex flex-col gap-2
                    sm:flex-row sm:items-center
                    sm:justify-between
                ">
                    <p className="text-xs text-slate-500">
                        Execution history does not represent
                        live scanner availability.
                    </p>

                    <span className="
                        text-xs font-medium
                        text-slate-600
                    ">
                        {completedExecutions} of {scanners.length}
                        {" "}latest executions completed
                    </span>
                </div>
            }
        >
            {scanners.length > 0 ? (
                <div className="
                    grid min-w-0 grid-cols-1 gap-4
                    md:grid-cols-2
                    2xl:grid-cols-3
                ">
                    {scanners.map((scanner) => (
                        <ScannerExecutionCard
                            key={scanner.scanner}
                            scanner={scanner}
                        />
                    ))}
                </div>
            ) : (
                <div className="
                    rounded-lg border border-dashed
                    border-slate-200 py-10
                    text-center text-sm text-slate-500
                ">
                    No scanner information available.
                </div>
            )}
        </DashboardPanel>
    );
}