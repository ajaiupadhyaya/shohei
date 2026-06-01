"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import clsx from "clsx";
import Image from "next/image";

import { D3CorrelationHeatmap } from "@/components/d3-correlation-heatmap";
import { PlotlyChart } from "@/components/plotly-chart";
import type {
  AssetPoint,
  AssetTimeseries,
  Correlations,
  EventStudy,
  Manifest,
  Overview,
  ResearchSummary,
} from "@/types/dashboard";

type Props = {
  manifest: Manifest;
  overview: Overview;
  assetTimeseries: AssetTimeseries;
  correlations: Correlations;
  eventStudy: EventStudy;
  researchSummary: ResearchSummary;
};

const tabs = [
  "Overview",
  "Ohtani Signal Engine",
  "Signal Research",
  "Backtest Lab",
  "Model Explainability",
  "Final Findings",
] as const;

type Tab = (typeof tabs)[number];
const emptyPoints: AssetPoint[] = [];
const panelClass = "rounded-3xl border border-slate-800/80 bg-slate-950/60 shadow-[0_20px_80px_-36px_rgba(16,185,129,0.3)] backdrop-blur";

const tabDescriptions: Record<Tab, string> = {
  Overview: "High-level performance, drawdown behavior, and monthly return texture.",
  "Ohtani Signal Engine": "How match-level baseball signals evolve into a tradable market index.",
  "Signal Research": "Cross-feature relationships and directional response diagnostics.",
  "Backtest Lab": "Interactive scenario design with realistic cost and slippage controls.",
  "Model Explainability": "Shock-event decomposition and feature relevance breakdown.",
  "Final Findings": "Narrative synthesis, constraints, and practical interpretation.",
};

function pct(value: number, digits = 2): string {
  return `${value.toFixed(digits)}%`;
}

function drawdownSeries(points: AssetPoint[]): number[] {
  let peak = -Infinity;
  return points.map((point) => {
    peak = Math.max(peak, point.equity_curve);
    return ((point.equity_curve / peak) - 1) * 100;
  });
}

function monthlyHeatmap(points: AssetPoint[]) {
  const buckets = new Map<string, number[]>();
  for (const point of points) {
    const month = point.signal_date.slice(0, 7);
    const list = buckets.get(month) ?? [];
    list.push(point.strategy_return);
    buckets.set(month, list);
  }
  const months = [...buckets.keys()].sort();
  return {
    x: months,
    z: [months.map((month) => {
      const values = buckets.get(month) ?? [];
      const compounded = values.reduce((acc, value) => acc * (1 + value), 1) - 1;
      return compounded * 100;
    })],
  };
}

function runScenario(
  points: AssetPoint[],
  threshold: number,
  costBps: number,
  slippageBps: number,
  longShort: boolean
) {
  let equity = 1;
  let benchmark = 1;
  let prevPosition = 0;

  const strategyCurve: number[] = [];
  const benchmarkCurve: number[] = [];
  const returns: number[] = [];
  const positions: number[] = [];

  for (const point of points) {
    let position = 0;
    if (longShort) {
      if (point.ohtani_index_simple > threshold) {
        position = 1;
      } else if (point.ohtani_index_simple < -threshold) {
        position = -1;
      }
    } else {
      position = point.ohtani_index_simple > threshold ? 1 : 0;
    }

    const turnover = Math.abs(position - prevPosition);
    const gross = position * point.ret_next_close_to_close;
    const cost = (costBps + slippageBps) / 10000 * turnover;
    const net = gross - cost;

    equity *= 1 + net;
    benchmark *= 1 + point.ret_next_close_to_close;

    strategyCurve.push(equity);
    benchmarkCurve.push(benchmark);
    returns.push(net);
    positions.push(position);
    prevPosition = position;
  }

  return { strategyCurve, benchmarkCurve, returns, positions };
}

export function DashboardClient({
  manifest,
  overview,
  assetTimeseries,
  correlations,
  eventStudy,
  researchSummary,
}: Props) {
  const prefersReducedMotion = useReducedMotion();
  const [tab, setTab] = useState<Tab>("Overview");
  const [asset, setAsset] = useState(manifest.assets[0] ?? "SPY");
  const [scenarioThreshold, setScenarioThreshold] = useState(0.7);
  const [costBps, setCostBps] = useState(2);
  const [slippageBps, setSlippageBps] = useState(5);
  const [longShort, setLongShort] = useState(false);
  const [presentationMode, setPresentationMode] = useState(true);

  const points = useMemo(
    () => assetTimeseries[asset]?.points ?? emptyPoints,
    [assetTimeseries, asset]
  );
  const dates = points.map((point) => point.signal_date);
  const drawdown = useMemo(() => drawdownSeries(points), [points]);
  const monthly = useMemo(() => monthlyHeatmap(points), [points]);
  const scenario = useMemo(
    () => runScenario(points, scenarioThreshold, costBps, slippageBps, longShort),
    [points, scenarioThreshold, costBps, slippageBps, longShort]
  );

  const topSignalDays = useMemo(
    () =>
      [...points]
        .sort((a, b) => b.ohtani_index_simple - a.ohtani_index_simple)
        .slice(0, 10),
    [points]
  );

  const findingsNarrative = useMemo(() => {
    const winner = overview.headline.best_asset_by_sharpe;
    const loser = overview.headline.worst_asset_by_sharpe;
    const avgSharpe = overview.headline.avg_sharpe;
    return [
      `We tested a reproducible signal pipeline over ${manifest.date_window.start} to ${manifest.date_window.end}.`,
      `Baseline results are mixed: ${winner} leads Sharpe (${overview.headline.best_sharpe.toFixed(3)}), while ${loser} is weakest (${overview.headline.worst_sharpe.toFixed(3)}).`,
      `Average cross-asset Sharpe is ${avgSharpe.toFixed(3)}, indicating weak broad persistence.`,
      "Interpretation: this is a research-grade experiment with selective pockets of signal, not robust market-wide alpha.",
    ];
  }, [manifest.date_window.end, manifest.date_window.start, overview.headline]);

  const selectedAssetSummary = useMemo(
    () => overview.leaderboard.find((row) => row.asset === asset) ?? null,
    [overview.leaderboard, asset]
  );

  const confidenceLabel = useMemo(() => {
    const score = overview.headline.avg_sharpe;
    if (score >= 0.85) {
      return "Moderate confidence";
    }
    if (score >= 0.5) {
      return "Early-stage confidence";
    }
    return "Low confidence";
  }, [overview.headline.avg_sharpe]);

  const activeTabIndex = tabs.findIndex((item) => item === tab);
  const hasPoints = points.length > 0;

  return (
    <div className="relative mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 py-5 sm:gap-6 sm:px-6 sm:py-8">
      <div className="pointer-events-none absolute -left-24 top-0 hidden h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl md:block" />
      <div className="pointer-events-none absolute -right-12 top-48 hidden h-72 w-72 rounded-full bg-sky-500/10 blur-3xl md:block" />

      <header className={`${panelClass} overflow-hidden p-5 sm:p-7`}>
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-emerald-300">The Ohtani Factor</p>
            <h1 className="mt-3 text-2xl font-semibold leading-tight text-white sm:text-3xl md:text-4xl">
              Quant Research Console
            </h1>
            <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-300">
              A narrative-first view of the Ohtani signal experiment, designed for human interpretation as much as technical rigor.
              Data contract: <span className="font-medium text-slate-200">{manifest.schema_version}</span> | Updated{" "}
              {manifest.generated_at_utc}.
            </p>
            <div className="mt-4 inline-flex items-center rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[11px] text-emerald-200 sm:text-xs">
              Analyst note: {findingsNarrative[2]}
            </div>
          </div>
          <div className="flex w-full flex-col items-start gap-2 sm:w-auto sm:items-end">
            <button
              type="button"
              onClick={() => setPresentationMode((prev) => !prev)}
              className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-200 transition hover:border-emerald-300 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              {presentationMode ? "Hide media module" : "Show media module"}
            </button>
            <p className="text-xs text-slate-400">
              Date window: {manifest.date_window.start} to {manifest.date_window.end}
            </p>
          </div>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <motion.div whileHover={{ y: -3 }} className={`${panelClass} p-5`}>
          <p className="text-xs uppercase tracking-wide text-slate-400">Top risk-adjusted asset</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-300">{overview.headline.best_asset_by_sharpe}</p>
          <p className="mt-1 text-sm text-slate-300">Sharpe {overview.headline.best_sharpe.toFixed(3)}</p>
        </motion.div>
        <motion.div whileHover={{ y: -3 }} className={`${panelClass} p-5`}>
          <p className="text-xs uppercase tracking-wide text-slate-400">Cross-asset sharpe</p>
          <p className="mt-2 text-2xl font-semibold text-white">{overview.headline.avg_sharpe.toFixed(3)}</p>
          <p className="mt-1 text-sm text-slate-300">
            {confidenceLabel} across {manifest.assets.length} assets
          </p>
        </motion.div>
        <motion.div whileHover={{ y: -3 }} className={`${panelClass} p-5`}>
          <p className="text-xs uppercase tracking-wide text-slate-400">Average cumulative return</p>
          <p className="mt-2 text-2xl font-semibold text-sky-300">
            {pct(overview.headline.avg_cumulative_return_pct)}
          </p>
          <p className="mt-1 text-sm text-slate-300">Includes transaction cost assumptions</p>
        </motion.div>
        <motion.div whileHover={{ y: -3 }} className={`${panelClass} p-5`}>
          <p className="text-xs uppercase tracking-wide text-slate-400">Lowest sharpe asset</p>
          <p className="mt-2 text-2xl font-semibold text-rose-300">{overview.headline.worst_asset_by_sharpe}</p>
          <p className="mt-1 text-sm text-slate-300">Sharpe {overview.headline.worst_sharpe.toFixed(3)}</p>
        </motion.div>
      </section>

      <section className={`${panelClass} grid gap-5 p-4 sm:p-5 lg:grid-cols-[1fr_2fr]`}>
        <div className="space-y-3">
          <label className="text-xs uppercase tracking-wide text-slate-400" htmlFor="asset">
            Focus asset
          </label>
          <select
            id="asset"
            className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 outline-none transition focus:border-emerald-400 focus-visible:ring-2 focus-visible:ring-emerald-300/70"
            value={asset}
            onChange={(event) => setAsset(event.target.value)}
          >
            {manifest.assets.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {selectedAssetSummary && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-300">
              <p className="font-semibold text-slate-100">{selectedAssetSummary.asset} snapshot</p>
              <p className="mt-1">Sharpe {selectedAssetSummary.sharpe.toFixed(3)}</p>
              <p>Sortino {selectedAssetSummary.sortino.toFixed(3)}</p>
              <p>Max drawdown {pct(selectedAssetSummary.max_drawdown_pct)}</p>
              <p>Trades {selectedAssetSummary.num_trades}</p>
            </div>
          )}
        </div>
        <div>
          <p className="mb-3 text-xs uppercase tracking-wide text-slate-400">Research modules</p>
          <div
            className="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="tablist"
            aria-label="Dashboard research modules"
            onKeyDown={(event) => {
              if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
                return;
              }
              event.preventDefault();
              const delta = event.key === "ArrowRight" ? 1 : -1;
              const nextIndex = (activeTabIndex + delta + tabs.length) % tabs.length;
              setTab(tabs[nextIndex]);
            }}
          >
            {tabs.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                role="tab"
                aria-selected={tab === item}
                className={clsx(
                  "snap-start whitespace-nowrap rounded-full border px-3 py-1.5 text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950",
                  tab === item
                    ? "border-emerald-400 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-700 text-slate-300 hover:border-slate-500"
                )}
              >
                {item}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-slate-300">{tabDescriptions[tab]}</p>
        </div>
      </section>

      <AnimatePresence mode="wait">
        <motion.section
          key={tab}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
          transition={{ duration: prefersReducedMotion ? 0.08 : 0.22 }}
          className="grid gap-4"
        >
          {!hasPoints && (
            <div className={`${panelClass} p-5 text-sm text-slate-300`}>
              No time-series points found for <span className="font-semibold text-slate-100">{asset}</span>. Try another
              asset to view charts and diagnostics.
            </div>
          )}
          {tab === "Overview" && (
            <>
              <div className={`${panelClass} p-4 sm:p-5`}>
                <h2 className="mb-2 text-lg font-semibold text-white">Equity vs Benchmark ({asset})</h2>
                <p className="mb-4 text-sm text-slate-300">
                  Performance trajectory of signal-driven positioning relative to a passive baseline.
                </p>
                <PlotlyChart
                  className="h-[300px] sm:h-[360px]"
                  data={[
                    {
                      x: dates,
                      y: points.map((point) => point.equity_curve),
                      type: "scatter",
                      mode: "lines",
                      name: "Strategy",
                      line: { color: "#34d399", width: 2.3 },
                    },
                    {
                      x: dates,
                      y: points.map((point) => point.benchmark_curve),
                      type: "scatter",
                      mode: "lines",
                      name: "Benchmark",
                      line: { color: "#38bdf8", width: 1.8 },
                    },
                  ]}
                  layout={{ yaxis: { title: { text: "Growth of $1" } } }}
                />
              </div>
              <div className="grid gap-4 lg:grid-cols-3">
                <div className={`${panelClass} p-4 lg:col-span-2`}>
                  <h3 className="mb-3 text-sm font-semibold text-slate-100">Drawdown profile</h3>
                  <PlotlyChart
                    className="h-[240px] sm:h-[280px]"
                    data={[
                      {
                        x: dates,
                        y: drawdown,
                        type: "scatter",
                        mode: "lines",
                        fill: "tozeroy",
                        name: "Drawdown %",
                        line: { color: "#fb7185", width: 2 },
                      },
                    ]}
                    layout={{ yaxis: { title: { text: "Drawdown %" } } }}
                  />
                </div>
                <div className={`${panelClass} p-4`}>
                  <h3 className="mb-3 text-sm font-semibold text-slate-100">Asset leaderboard</h3>
                  <div className="space-y-2">
                    {overview.leaderboard.slice(0, 6).map((row, index) => (
                      <div
                        key={row.asset}
                        className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2 text-xs"
                      >
                        <span className="text-slate-200">
                          #{index + 1} {row.asset}
                        </span>
                        <span className={row.sharpe >= 0 ? "text-emerald-300" : "text-rose-300"}>
                          Sharpe {row.sharpe.toFixed(3)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className={`${panelClass} p-4`}>
                <h3 className="mb-3 text-sm font-semibold text-slate-100">Monthly return heatmap</h3>
                <PlotlyChart
                  className="h-[220px] sm:h-[260px]"
                  data={[{ x: monthly.x, y: ["Monthly Return"], z: monthly.z, type: "heatmap", colorscale: "Viridis", colorbar: { title: { text: "%" } } }]}
                  layout={{ margin: { l: 70, r: 24, t: 16, b: 60 } }}
                />
              </div>
            </>
          )}

          {tab === "Ohtani Signal Engine" && (
            <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
              <div className={`${panelClass} p-4 sm:p-5`}>
                <h2 className="mb-2 text-lg font-semibold text-white">Ohtani Performance Index Timeline</h2>
                <p className="mb-4 text-sm text-slate-300">
                  Signal intensity over time with event overlays to expose human-performance shocks.
                </p>
                <PlotlyChart
                  className="h-[320px] sm:h-[420px]"
                  data={[
                    {
                      x: dates,
                      y: points.map((point) => point.ohtani_index_simple),
                      type: "scatter",
                      mode: "lines",
                      name: "Index",
                      line: { color: "#e2e8f0", width: 2 },
                    },
                    {
                      x: points.filter((point) => point.attention_shock === 1).map((point) => point.signal_date),
                      y: points.filter((point) => point.attention_shock === 1).map((point) => point.ohtani_index_simple),
                      type: "scatter",
                      mode: "markers",
                      name: "Attention Shock",
                      marker: { color: "#14b8a6", size: 8 },
                    },
                    {
                      x: points.filter((point) => point.bad_game_shock === 1).map((point) => point.signal_date),
                      y: points.filter((point) => point.bad_game_shock === 1).map((point) => point.ohtani_index_simple),
                      type: "scatter",
                      mode: "markers",
                      name: "Bad Game Shock",
                      marker: { color: "#fb7185", size: 8 },
                    },
                  ]}
                />
              </div>
              <div className={`${panelClass} p-4`}>
                <h3 className="mb-3 text-sm font-semibold text-slate-100">Top signal days</h3>
                <div className="space-y-2">
                  {topSignalDays.map((point) => (
                    <div
                      key={`${point.signal_date}-${point.ohtani_index_simple}`}
                      className="rounded-xl border border-slate-800 bg-slate-900/70 p-2 text-xs text-slate-200"
                    >
                      <p className="font-semibold">{point.signal_date}</p>
                      <p>Index: {point.ohtani_index_simple.toFixed(3)}</p>
                      <p>
                        HR: {point.home_runs} | Hits: {point.hits} | Total Bases: {point.total_bases}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === "Signal Research" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <D3CorrelationHeatmap correlations={correlations} />
              <div className={`${panelClass} p-4`}>
                <h3 className="mb-3 text-sm font-semibold text-slate-100">Signal vs next-day return</h3>
                <PlotlyChart
                  className="h-[320px] sm:h-[420px]"
                  data={[
                    {
                      x: points.map((point) => point.ohtani_index_simple),
                      y: points.map((point) => point.ret_next_close_to_close * 100),
                      type: "scattergl",
                      mode: "markers",
                      name: "Observations",
                      marker: { color: "#38bdf8", opacity: 0.55, size: 6 },
                    },
                  ]}
                  layout={{ xaxis: { title: { text: "Ohtani Index (simple)" } }, yaxis: { title: { text: "Next Return %" } } }}
                />
              </div>
            </div>
          )}

          {tab === "Backtest Lab" && (
            <>
              <div className={`${panelClass} grid gap-3 p-4 sm:gap-4 lg:grid-cols-4`}>
                <label className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-300">
                  Threshold ({scenarioThreshold.toFixed(2)})
                  <input
                    type="range"
                    min={-0.5}
                    max={2}
                    step={0.05}
                    value={scenarioThreshold}
                    onChange={(event) => setScenarioThreshold(Number(event.target.value))}
                    className="mt-2 w-full accent-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70"
                  />
                </label>
                <label className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-300">
                  Transaction Cost bps ({costBps})
                  <input
                    type="range"
                    min={0}
                    max={25}
                    step={1}
                    value={costBps}
                    onChange={(event) => setCostBps(Number(event.target.value))}
                    className="mt-2 w-full accent-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70"
                  />
                </label>
                <label className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-300">
                  Slippage bps ({slippageBps})
                  <input
                    type="range"
                    min={0}
                    max={35}
                    step={1}
                    value={slippageBps}
                    onChange={(event) => setSlippageBps(Number(event.target.value))}
                    className="mt-2 w-full accent-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300/70"
                  />
                </label>
                <label className="flex items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={longShort}
                    onChange={(event) => setLongShort(event.target.checked)}
                    className="accent-emerald-400"
                  />
                  Long / Short
                </label>
              </div>

              <div className={`${panelClass} p-4`}>
                <h2 className="mb-3 text-lg font-semibold text-white">Scenario Equity ({asset})</h2>
                <PlotlyChart
                  className="h-[300px] sm:h-[360px]"
                  data={[
                    {
                      x: dates,
                      y: scenario.strategyCurve,
                      type: "scatter",
                      mode: "lines",
                      name: "Scenario Strategy",
                      line: { color: "#34d399", width: 2.1 },
                    },
                    {
                      x: dates,
                      y: scenario.benchmarkCurve,
                      type: "scatter",
                      mode: "lines",
                      name: "Benchmark",
                      line: { color: "#38bdf8", width: 1.8 },
                    },
                  ]}
                />
              </div>
            </>
          )}

          {tab === "Model Explainability" && (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className={`${panelClass} p-4`}>
                <h3 className="mb-3 text-sm font-semibold text-slate-100">Event study: attention vs bad-game shock</h3>
                <PlotlyChart
                  className="h-[300px] sm:h-[360px]"
                  data={[
                    {
                      x: eventStudy.attention_shock.map((item) => `H+${item.horizon_days}`),
                      y: eventStudy.attention_shock.map((item) => item.avg_return_pct),
                      type: "bar",
                      name: "Attention Shock",
                      marker: { color: "#14b8a6" },
                    },
                    {
                      x: eventStudy.bad_game_shock.map((item) => `H+${item.horizon_days}`),
                      y: eventStudy.bad_game_shock.map((item) => item.avg_return_pct),
                      type: "bar",
                      name: "Bad Game Shock",
                      marker: { color: "#fb7185" },
                    },
                  ]}
                  layout={{ barmode: "group", yaxis: { title: { text: "Average Return %" } } }}
                />
              </div>
              <div className={`${panelClass} p-4`}>
                <h3 className="mb-3 text-sm font-semibold text-slate-100">Feature relationships to target</h3>
                <div className="space-y-2 text-sm text-slate-300">
                  {correlations.matrix
                    .filter((cell) => cell.x === "ret_next_close_to_close" && cell.y !== "ret_next_close_to_close")
                    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
                    .slice(0, 8)
                    .map((cell) => (
                      <div
                        key={`${cell.x}-${cell.y}`}
                        className="flex justify-between rounded-md border border-slate-800 bg-slate-900/70 px-3 py-2"
                      >
                        <span>{cell.y.replaceAll("_", " ")}</span>
                        <span className={cell.value >= 0 ? "text-emerald-300" : "text-rose-300"}>
                          {cell.value.toFixed(3)}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {tab === "Final Findings" && (
            <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
              <article className={`${panelClass} p-6`}>
                <h2 className="text-xl font-semibold text-white">Professional summary and analysis</h2>
                <p className="mt-3 text-sm leading-6 text-slate-300">{researchSummary.executive_summary}</p>
                <ul className="mt-4 space-y-2 text-sm text-slate-200">
                  {findingsNarrative.map((line) => (
                    <li key={line} className="rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2">
                      {line}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs text-slate-400">
                  Educational research only. Findings are exploratory and should not be interpreted as investment advice.
                </p>
              </article>
              <aside className={`${panelClass} p-6`}>
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-300">Research findings</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-200">
                  {researchSummary.key_findings.map((item) => (
                    <li key={item} className="rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2">
                      {item}
                    </li>
                  ))}
                </ul>
                <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">Limitations</h4>
                <ul className="mt-2 space-y-2 text-xs text-slate-300">
                  {researchSummary.limitations.map((item) => (
                    <li key={item} className="rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2">
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 rounded-xl border border-amber-700/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  Verdict: <span className="font-semibold">{researchSummary.verdict.replaceAll("_", " ")}</span>
                </p>
                {presentationMode && (
                  <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/70 p-3">
                    <p className="mb-2 text-xs uppercase text-slate-400">Presentation media (optional GIF)</p>
                    <Image
                      src="/media/ohtani-research-reel.gif"
                      alt="Optional project storytelling reel"
                      width={640}
                      height={352}
                      className="h-44 w-full rounded-lg object-cover"
                    />
                    <p className="mt-2 text-[11px] text-slate-500">
                      Add your own GIF at <code>/public/media/ohtani-research-reel.gif</code> for demos.
                    </p>
                  </div>
                )}
              </aside>
            </div>
          )}
        </motion.section>
      </AnimatePresence>
    </div>
  );
}
