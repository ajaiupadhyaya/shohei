import { DashboardClient } from "@/components/dashboard-client";
import {
  hasDashboardData,
  loadAssetTimeseries,
  loadCorrelations,
  loadEventStudy,
  loadManifest,
  loadOverview,
  loadResearchSummary,
} from "@/lib/dashboard-data";

export default async function Home() {
  if (!(await hasDashboardData())) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-3xl items-center px-6">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
          <h1 className="text-2xl font-semibold text-slate-100">Dashboard data not found</h1>
          <p className="mt-3 text-sm text-slate-300">
            Run the research pipeline and export flow first:
          </p>
          <pre className="mt-4 rounded-lg bg-slate-900 p-4 text-xs text-slate-200">
            uv run --project ohtani-quant-factor python ohtani-quant-factor/scripts/run_pipeline.py{"\n"}
            uv run --project ohtani-quant-factor python ohtani-quant-factor/scripts/run_backtest.py{"\n"}
            uv run --project ohtani-quant-factor python ohtani-quant-factor/scripts/export_dashboard_data.py{"\n"}
            npm run sync:data
          </pre>
        </div>
      </main>
    );
  }

  const [manifest, overview, assetTimeseries, correlations, eventStudy, researchSummary] =
    await Promise.all([
      loadManifest(),
      loadOverview(),
      loadAssetTimeseries(),
      loadCorrelations(),
      loadEventStudy(),
      loadResearchSummary(),
    ]);

  return (
    <main className="min-h-screen">
      <DashboardClient
        manifest={manifest}
        overview={overview}
        assetTimeseries={assetTimeseries}
        correlations={correlations}
        eventStudy={eventStudy}
        researchSummary={researchSummary}
      />
    </main>
  );
}
