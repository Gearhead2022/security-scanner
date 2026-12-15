import Link from "next/link";

import { getDashboardOverview } from "@/lib/api/dashboard";

import { formatScanDate } from "@/lib/utils/scan-format";

import DashboardSummary from "@/components/dashboard/DashboardSummary";
import FindingsSeverityChart from "@/components/dashboard/FindingsSeverityChart";
import ScanStatusChart from "@/components/dashboard/ScanStatusChart";
import ScannerOverview from "@/components/dashboard/ScannerOverview";
import RecentScans from "@/components/dashboard/RecentScans";
import DashboardRefresh from "@/components/dashboard/DashboardRefresh";

// ==========================================
// DASHBOARD PAGE
// ==========================================

export default async function DashboardPage() {
  const dashboard = await getDashboardOverview();

  const lastUpdated = formatScanDate(
    dashboard.generatedAt
  );

  // ==========================================
  // ACTIVE SCAN DETECTION
  // ==========================================

  const activeScanCount =
    dashboard.scansByStatus.PENDING +
    dashboard.scansByStatus.QUEUED +
    dashboard.scansByStatus.RUNNING;

  const hasActiveScans = activeScanCount > 0;

  return (
    <main className="w-full min-w-0 p-4 sm:p-6 lg:p-8">
      <div className="w-full space-y-6">

        {/* PAGE HEADER */}
        <div className="
                    flex flex-col gap-4
                    lg:flex-row lg:items-center
                    lg:justify-between
                ">
          <div className="min-w-0">
            <h1 className="
                            text-2xl font-bold
                            tracking-tight text-slate-900
                        ">
              Security Dashboard
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Monitor security findings,
              scan coverage and activity.
            </p>

            <p className="mt-2 text-xs text-slate-400">
              Last updated: {lastUpdated}
            </p>
          </div>

          {/* DASHBOARD ACTIONS */}
          <div className="
                        flex flex-wrap items-center gap-3
                    ">
            <DashboardRefresh
              hasActiveScans={hasActiveScans}
            />

            <Link
              href="/scans"
              className="
                                inline-flex items-center
                                justify-center gap-2
                                whitespace-nowrap rounded-lg
                                bg-blue-600 px-4 py-2.5
                                text-sm font-medium text-white
                                transition-colors
                                hover:bg-blue-700
                                focus-visible:outline-2
                                focus-visible:outline-offset-2
                                focus-visible:outline-blue-600
                            "
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m9 5 12 7-12 7V5Z" />
              </svg>

              Run Scan
            </Link>
          </div>
        </div>

        {/* DASHBOARD SUMMARY */}
        <DashboardSummary
          summary={dashboard.summary}
          findingsBySeverity={
            dashboard.findingsBySeverity
          }
          scansByStatus={
            dashboard.scansByStatus
          }
          targetCoverage={
            dashboard.targetCoverage
          }
        />

        {/* DASHBOARD VISUALIZATIONS */}
        <div className="
                    grid min-w-0 grid-cols-1
                    gap-6 xl:grid-cols-2
                ">
          <FindingsSeverityChart
            findingsBySeverity={
              dashboard.findingsBySeverity
            }
          />

          <ScanStatusChart
            scansByStatus={
              dashboard.scansByStatus
            }
          />
        </div>

        {/* SCANNER OVERVIEW */}
        <ScannerOverview
          scanners={dashboard.scanners}
        />

        {/* RECENT SCAN ACTIVITY */}
        <RecentScans
          recentScans={dashboard.recentScans}
        />

      </div>
    </main>
  );
}
