"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import clsx from "clsx";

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

const CHART = {
  strategy: "#6B8F7A",
  benchmark: "#C4816A",
  index: "#4A6B5A",
  shockGood: "#6B8F7A",
  shockBad: "#B85C4A",
  heatLow: "#B85C4A",
  heatMid: "#F7F0E8",
  heatHigh: "#6B8F7A",
} as const;

const tabDescriptions: Record<Tab, string> = {
  Overview: "Performance, drawdowns, and the rhythm of monthly returns.",
  "Ohtani Signal Engine": "How match-day signals become a tradable index.",
  "Signal Research": "Feature relationships and directional responses.",
  "Backtest Lab": "Scenario design with realistic cost and slippage.",
  "Model Explainability": "Shock events and what drives the signal.",
  "Final Findings": "Synthesis, constraints, and honest interpretation.",
};

function pct(value: number, digits = 2): string {
  return `${value.toFixed(digits)}%`;
}

function drawdownSeries(points: AssetPoint[]): number[] {
  let peak = -Infinity;
  return points.map((point) => {
    peak = Math.max(peak, point.equity_curve);
    return (point.equity_curve / peak - 1) * 100;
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
    z: [
      months.map((month) => {
        const values = buckets.get(month) ?? [];
        const compounded = values.reduce((acc, value) => acc * (1 + value), 1) - 1;
        return compounded * 100;
      }),
    ],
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
    const cost = ((costBps + slippageBps) / 10000) * turnover;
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
      "This is a research-grade experiment with selective pockets of signal — not robust market-wide alpha.",
    ];
  }, [manifest.date_window.end, manifest.date_window.start, overview.headline]);

  const selectedAssetSummary = useMemo(
    () => overview.leaderboard.find((row) => row.asset === asset) ?? null,
    [overview.leaderboard, asset]
  );

  const confidenceLabel = useMemo(() => {
    const score = overview.headline.avg_sharpe;
    if (score >= 0.85) return "Moderate confidence";
    if (score >= 0.5) return "Early-stage confidence";
    return "Low confidence";
  }, [overview.headline.avg_sharpe]);

  const hasPoints = points.length > 0;

  return (
    <div className="bg-cream text-on-surface font-body min-h-screen bg-forest-glow bg-no-repeat">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-bark/8 bg-cream/80 backdrop-blur-md">
        <nav className="mx-auto flex w-full max-w-6xl items-center justify-between px-margin-page py-5">
          <div className="font-display text-xl font-medium tracking-tight text-forest-deep">
            The Ohtani Factor
          </div>
          <div className="hidden items-center gap-7 md:flex">
            {tabs.slice(0, 4).map((item) => (
              <button
                key={item}
                onClick={() => setTab(item)}
                className={clsx(
                  "nav-link text-sm outline-none transition-colors",
                  tab === item
                    ? "active font-medium text-forest-deep"
                    : "text-muted hover:text-bark"
                )}
              >
                {item.replace("Ohtani ", "")}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => alert("Connecting to execution pipeline...")}
              className="btn-primary hidden sm:inline-flex"
            >
              Execute trade
            </button>
            <span className="material-symbols-outlined cursor-pointer text-muted transition-colors hover:text-terracotta">
              account_circle
            </span>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-margin-page py-stack-lg">
        {/* Hero */}
        <section className="mb-12">
          <div className="mb-8 flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="mb-3 text-label-caps font-medium uppercase tracking-widest text-terracotta">
                Research dashboard
              </p>
              <h1 className="mb-4 font-display text-[clamp(2.5rem,6vw,3.75rem)] font-light leading-[1.05] tracking-tight text-bark">
                Quant research,
                <span className="block italic text-forest-mid">human warmth.</span>
              </h1>
              <p className="max-w-xl text-body-md leading-relaxed text-on-surface-variant">
                A narrative-first view of the Ohtani signal experiment — built for honest
                interpretation as much as technical rigor. Schema{" "}
                <span className="font-mono text-sm text-forest-mid">{manifest.schema_version}</span>
                {" · "}Updated {manifest.generated_at_utc}.
              </p>
            </div>
            <div className="text-left md:text-right">
              <p className="mb-2 text-label-caps uppercase tracking-widest text-muted">
                Date window
              </p>
              <div className="inline-block rounded-xl bg-warm-white px-4 py-2 font-mono text-data-sm shadow-soft">
                {manifest.date_window.start} — {manifest.date_window.end}
              </div>
              <button
                onClick={() => setPresentationMode((prev) => !prev)}
                className="btn-soft mt-4 px-4 py-2 text-sm"
              >
                {presentationMode ? "Hide media" : "Show media"}
              </button>
            </div>
          </div>

          {/* Analyst note */}
          <div className="note-callout flex items-start gap-4 p-6">
            <span className="material-symbols-outlined mt-0.5 text-[22px] text-amber">eco</span>
            <div>
              <p className="mb-1 text-label-caps font-medium uppercase tracking-widest text-cedar">
                Analyst note
              </p>
              <p className="text-lg font-light italic leading-relaxed text-bark">
                &ldquo;{findingsNarrative[2]} We recommend focusing on asset risk/reward
                convexities in the backtest lab below.&rdquo;
              </p>
            </div>
          </div>
        </section>

        {/* Metrics */}
        <section className="mb-12 grid grid-cols-1 gap-gutter sm:grid-cols-2 lg:grid-cols-4">
          <div className="surface-card p-6">
            <p className="mb-3 text-label-caps uppercase tracking-widest text-muted">
              Top risk-adjusted
            </p>
            <p className="mb-1 font-display text-3xl text-forest-deep">
              {overview.headline.best_asset_by_sharpe}
            </p>
            <p className="flex items-center gap-1 font-mono text-data-sm text-success">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              Sharpe {overview.headline.best_sharpe.toFixed(3)}
            </p>
          </div>

          <div className="surface-card p-6">
            <p className="mb-3 text-label-caps uppercase tracking-widest text-muted">
              Cross-asset Sharpe
            </p>
            <p
              className={clsx(
                "mb-1 font-display text-3xl",
                overview.headline.avg_sharpe >= 0 ? "text-success" : "text-error"
              )}
            >
              {overview.headline.avg_sharpe.toFixed(3)}
            </p>
            <p className="font-mono text-data-sm text-muted">
              {confidenceLabel} · {manifest.assets.length} assets
            </p>
          </div>

          <div className="surface-card p-6">
            <p className="mb-3 text-label-caps uppercase tracking-widest text-muted">
              Avg cumulative return
            </p>
            <p
              className={clsx(
                "mb-1 font-display text-3xl",
                overview.headline.avg_cumulative_return_pct >= 0 ? "text-success" : "text-error"
              )}
            >
              {pct(overview.headline.avg_cumulative_return_pct)}
            </p>
            <p className="font-mono text-data-sm text-muted">Includes transaction costs</p>
          </div>

          <div className="surface-card border-error/20 p-6">
            <p className="mb-3 text-label-caps uppercase tracking-widest text-muted">
              Lowest Sharpe
            </p>
            <p className="mb-1 font-display text-3xl text-bark">
              {overview.headline.worst_asset_by_sharpe}
            </p>
            <p className="flex items-center gap-1 font-mono text-data-sm text-error">
              <span className="material-symbols-outlined text-[16px]">trending_down</span>
              Sharpe {overview.headline.worst_sharpe.toFixed(3)}
            </p>
          </div>
        </section>

        {/* Tab selector */}
        <div className="mb-8 flex flex-wrap items-center gap-2 border-b border-sand pb-6">
          <span className="mr-2 hidden text-label-caps uppercase tracking-widest text-muted sm:inline">
            Modules
          </span>
          {tabs.map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={clsx("tab-pill outline-none", tab === item && "active")}
            >
              {item}
            </button>
          ))}
          <p className="ml-auto hidden max-w-xs text-right text-sm italic text-muted xl:block">
            {tabDescriptions[tab]}
          </p>
        </div>

        <AnimatePresence mode="wait">
          <motion.section
            key={tab}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: prefersReducedMotion ? 0.08 : 0.25 }}
            className="grid w-full gap-4"
          >
            {!hasPoints && (
              <div className="surface-card p-5 text-sm text-bark">
                No time-series points found for{" "}
                <span className="font-medium text-terracotta">{asset}</span>. Select another asset
                to view charts.
              </div>
            )}

            {hasPoints && tab === "Overview" && (
              <>
                <div className="mb-6 grid grid-cols-1 gap-gutter lg:grid-cols-12">
                  <div className="space-y-gutter lg:col-span-8">
                    <div className="surface-card p-6 md:p-8">
                      <div className="mb-6 flex items-start justify-between border-b border-sand pb-4">
                        <div>
                          <h2 className="mb-1 font-display text-title-md text-bark">
                            Equity vs benchmark ({asset})
                          </h2>
                          <p className="font-mono text-data-sm text-muted">
                            Signal-driven positioning against a passive baseline.
                          </p>
                        </div>
                      </div>
                      <div className="chart-surface h-[320px] w-full overflow-hidden p-4">
                        <PlotlyChart
                          className="h-full w-full"
                          data={[
                            {
                              x: dates,
                              y: points.map((point) => point.equity_curve),
                              type: "scatter",
                              mode: "lines",
                              name: "Strategy",
                              line: { color: CHART.strategy, width: 2.5, shape: "spline" },
                            },
                            {
                              x: dates,
                              y: points.map((point) => point.benchmark_curve),
                              type: "scatter",
                              mode: "lines",
                              name: "Benchmark",
                              line: { color: CHART.benchmark, width: 1.8, dash: "dot", shape: "spline" },
                            },
                          ]}
                          layout={{ yaxis: { title: { text: "Growth of $1" } } }}
                        />
                      </div>
                      <div className="mt-5 flex justify-center gap-8">
                        <div className="flex items-center gap-2 text-sm text-muted">
                          <div className="h-1 w-6 rounded-full bg-success" />
                          Strategy
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted">
                          <div className="h-1 w-6 rounded-full border border-dashed border-terracotta bg-terracotta/30" />
                          Benchmark
                        </div>
                      </div>
                    </div>

                    <div className="surface-card p-6 md:p-8">
                      <div className="mb-6 border-b border-sand pb-4">
                        <h2 className="mb-1 font-display text-title-md text-bark">
                          Drawdown profile
                        </h2>
                        <p className="font-mono text-data-sm text-muted">
                          Peak-to-trough decline through the signal window.
                        </p>
                      </div>
                      <div className="chart-surface h-[220px] w-full overflow-hidden p-4">
                        <PlotlyChart
                          className="h-full w-full"
                          data={[
                            {
                              x: dates,
                              y: drawdown,
                              type: "scatter",
                              mode: "lines",
                              fill: "tozeroy",
                              name: "Drawdown %",
                              fillcolor: "rgba(196, 129, 106, 0.15)",
                              line: { color: CHART.benchmark, width: 2, shape: "spline" },
                            },
                          ]}
                          layout={{ yaxis: { title: { text: "Drawdown %" } } }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-gutter lg:col-span-4">
                    <div className="surface-card-elevated p-6 text-on-primary">
                      <p className="mb-4 text-label-caps uppercase tracking-widest text-amber/80">
                        Focus asset
                      </p>
                      <select
                        id="asset"
                        className="custom-select mb-6 w-full cursor-pointer rounded-xl border border-white/20 bg-warm-white px-4 py-3 font-display text-lg font-medium text-bark outline-none focus:ring-2 focus:ring-amber/40"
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
                        <div className="space-y-1 border-t border-white/15 pt-5 font-mono text-data-sm">
                          <p className="mb-3 text-label-caps uppercase tracking-widest text-amber/70">
                            {selectedAssetSummary.asset} snapshot
                          </p>
                          {[
                            {
                              label: "Sharpe",
                              value: selectedAssetSummary.sharpe.toFixed(3),
                              color:
                                selectedAssetSummary.sharpe >= 0 ? "text-sage" : "text-sunset",
                            },
                            { label: "Sortino", value: selectedAssetSummary.sortino.toFixed(3) },
                            {
                              label: "Max drawdown",
                              value: pct(selectedAssetSummary.max_drawdown_pct),
                              color: "text-sunset",
                            },
                            { label: "Total trades", value: String(selectedAssetSummary.num_trades) },
                          ].map((row) => (
                            <div
                              key={row.label}
                              className="flex items-center justify-between border-b border-white/10 py-2.5 last:border-0"
                            >
                              <span className="text-white/70">{row.label}</span>
                              <span className={clsx("font-medium", row.color)}>{row.value}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="surface-card p-6">
                      <h3 className="mb-5 border-b border-sand pb-3 font-display text-title-md text-bark">
                        Asset leaderboard
                      </h3>
                      <div className="space-y-2">
                        {overview.leaderboard.slice(0, 6).map((row, index) => (
                          <div
                            key={row.asset}
                            className={clsx(
                              "flex items-center justify-between rounded-xl px-4 py-3 font-mono text-data-sm transition-colors",
                              index === 0
                                ? "bg-success/10 text-forest-deep"
                                : "hover:bg-surface-container-low"
                            )}
                          >
                            <span className="font-medium">
                              {index + 1}. {row.asset}
                            </span>
                            <span className={row.sharpe >= 0 ? "text-success" : "text-error"}>
                              {row.sharpe.toFixed(3)}
                            </span>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={() =>
                          alert(`Leaderboard contains ${manifest.assets.length} assets.`)
                        }
                        className="btn-soft mt-5 w-full py-2.5 text-sm"
                      >
                        View all rankings
                      </button>
                    </div>
                  </div>
                </div>

                <section className="surface-card mb-6 p-6 md:p-8">
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-sand pb-4">
                    <div>
                      <h2 className="mb-1 font-display text-title-md text-bark">
                        Monthly return heatmap
                      </h2>
                      <p className="font-mono text-data-sm text-muted">
                        Compounded performance across the signal timeline.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted">
                      <span>−10%</span>
                      <div className="h-2.5 w-24 rounded-full bg-gradient-to-r from-error via-cream to-success" />
                      <span>+10%</span>
                    </div>
                  </div>
                  <div className="h-[240px] w-full overflow-hidden rounded-xl bg-warm-white p-4">
                    <PlotlyChart
                      className="h-full w-full"
                      data={[
                        {
                          x: monthly.x,
                          y: ["Monthly Return"],
                          z: monthly.z,
                          type: "heatmap",
                          colorscale: [
                            [0, CHART.heatLow],
                            [0.5, CHART.heatMid],
                            [1, CHART.heatHigh],
                          ],
                          colorbar: { title: { text: "%" } },
                        },
                      ]}
                      layout={{ margin: { l: 70, r: 24, t: 16, b: 60 } }}
                    />
                  </div>
                </section>
              </>
            )}

            {hasPoints && tab === "Ohtani Signal Engine" && (
              <div className="mb-6 grid grid-cols-1 gap-gutter lg:grid-cols-12">
                <div className="surface-card p-6 md:p-8 lg:col-span-8">
                  <div className="mb-6 border-b border-sand pb-4">
                    <h2 className="mb-1 font-display text-title-md text-bark">
                      Ohtani performance index
                    </h2>
                    <p className="font-mono text-data-sm text-muted">
                      Daily signal intensity from match performance overlays.
                    </p>
                  </div>
                  <div className="chart-surface h-[380px] w-full overflow-hidden p-4">
                    <PlotlyChart
                      className="h-full w-full"
                      data={[
                        {
                          x: dates,
                          y: points.map((point) => point.ohtani_index_simple),
                          type: "scatter",
                          mode: "lines",
                          name: "Index",
                          line: { color: CHART.index, width: 2, shape: "spline" },
                        },
                        {
                          x: points
                            .filter((point) => point.attention_shock === 1)
                            .map((point) => point.signal_date),
                          y: points
                            .filter((point) => point.attention_shock === 1)
                            .map((point) => point.ohtani_index_simple),
                          type: "scatter",
                          mode: "markers",
                          name: "Attention shock",
                          marker: { color: CHART.shockGood, size: 9, symbol: "circle" },
                        },
                        {
                          x: points
                            .filter((point) => point.bad_game_shock === 1)
                            .map((point) => point.signal_date),
                          y: points
                            .filter((point) => point.bad_game_shock === 1)
                            .map((point) => point.ohtani_index_simple),
                          type: "scatter",
                          mode: "markers",
                          name: "Bad game shock",
                          marker: { color: CHART.shockBad, size: 9, symbol: "x" },
                        },
                      ]}
                    />
                  </div>
                </div>

                <div className="surface-card p-6 lg:col-span-4">
                  <h3 className="mb-4 border-b border-sand pb-3 font-display text-title-md text-bark">
                    Top signal days
                  </h3>
                  <div className="h-[380px] space-y-2 overflow-y-auto pr-1">
                    {topSignalDays.map((point) => (
                      <div
                        key={`${point.signal_date}-${point.ohtani_index_simple}`}
                        className="rounded-xl border border-sand bg-surface-container-low px-4 py-3 transition-colors hover:bg-sand"
                      >
                        <div className="mb-1 flex items-center justify-between font-mono text-data-sm">
                          <span>{point.signal_date}</span>
                          <span className="text-terracotta">
                            {point.ohtani_index_simple.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-xs text-muted">
                          HR {point.home_runs} · Hits {point.hits} · TB {point.total_bases}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {hasPoints && tab === "Signal Research" && (
              <div className="mb-6 grid grid-cols-1 gap-gutter lg:grid-cols-12">
                <div className="lg:col-span-6">
                  <D3CorrelationHeatmap correlations={correlations} />
                </div>
                <div className="surface-card p-6 lg:col-span-6">
                  <div className="mb-4 border-b border-sand pb-3">
                    <h3 className="font-display text-title-md text-bark">
                      Signal vs next-day return
                    </h3>
                  </div>
                  <div className="chart-surface h-[360px] w-full overflow-hidden p-4">
                    <PlotlyChart
                      className="h-full w-full"
                      data={[
                        {
                          x: points.map((point) => point.ohtani_index_simple),
                          y: points.map((point) => point.ret_next_close_to_close * 100),
                          type: "scattergl",
                          mode: "markers",
                          name: "Observations",
                          marker: { color: CHART.strategy, opacity: 0.55, size: 6 },
                        },
                      ]}
                      layout={{
                        xaxis: { title: { text: "Ohtani index" } },
                        yaxis: { title: { text: "Next return %" } },
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {hasPoints && tab === "Backtest Lab" && (
              <>
                <div className="surface-card mb-6 grid grid-cols-1 gap-3 p-6 md:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      label: `Threshold (${scenarioThreshold.toFixed(2)})`,
                      el: (
                        <input
                          type="range"
                          min={-0.5}
                          max={2}
                          step={0.05}
                          value={scenarioThreshold}
                          onChange={(e) => setScenarioThreshold(Number(e.target.value))}
                          className="mt-3 w-full accent-forest-mid"
                        />
                      ),
                    },
                    {
                      label: `Cost bps (${costBps})`,
                      el: (
                        <input
                          type="range"
                          min={0}
                          max={25}
                          step={1}
                          value={costBps}
                          onChange={(e) => setCostBps(Number(e.target.value))}
                          className="mt-3 w-full accent-forest-mid"
                        />
                      ),
                    },
                    {
                      label: `Slippage bps (${slippageBps})`,
                      el: (
                        <input
                          type="range"
                          min={0}
                          max={35}
                          step={1}
                          value={slippageBps}
                          onChange={(e) => setSlippageBps(Number(e.target.value))}
                          className="mt-3 w-full accent-forest-mid"
                        />
                      ),
                    },
                  ].map((ctrl) => (
                    <label
                      key={ctrl.label}
                      className="flex flex-col justify-between rounded-xl bg-surface-container-low p-4 text-xs font-medium uppercase tracking-wider text-muted"
                    >
                      {ctrl.label}
                      {ctrl.el}
                    </label>
                  ))}
                  <label className="flex cursor-pointer select-none items-center gap-3 rounded-xl bg-surface-container-low p-4 text-xs font-medium uppercase tracking-wider text-muted">
                    <input
                      type="checkbox"
                      checked={longShort}
                      onChange={(e) => setLongShort(e.target.checked)}
                      className="h-4 w-4 rounded accent-forest-mid"
                    />
                    Long / short
                  </label>
                </div>

                <div className="surface-card mb-6 p-6 md:p-8">
                  <div className="mb-6 border-b border-sand pb-4">
                    <h2 className="mb-1 font-display text-title-md text-bark">
                      Scenario equity ({asset})
                    </h2>
                    <p className="font-mono text-data-sm text-muted">
                      Simulated compounding with custom transaction friction.
                    </p>
                  </div>
                  <div className="chart-surface h-[340px] w-full overflow-hidden p-4">
                    <PlotlyChart
                      className="h-full w-full"
                      data={[
                        {
                          x: dates,
                          y: scenario.strategyCurve,
                          type: "scatter",
                          mode: "lines",
                          name: "Scenario",
                          line: { color: CHART.strategy, width: 2.5, shape: "spline" },
                        },
                        {
                          x: dates,
                          y: scenario.benchmarkCurve,
                          type: "scatter",
                          mode: "lines",
                          name: "Benchmark",
                          line: { color: CHART.benchmark, width: 1.8, dash: "dot", shape: "spline" },
                        },
                      ]}
                    />
                  </div>
                </div>
              </>
            )}

            {hasPoints && tab === "Model Explainability" && (
              <div className="mb-6 grid grid-cols-1 gap-gutter lg:grid-cols-12">
                <div className="surface-card p-6 lg:col-span-6">
                  <h3 className="mb-4 border-b border-sand pb-3 font-display text-title-md text-bark">
                    Event study: attention vs bad-game shock
                  </h3>
                  <div className="chart-surface h-[320px] w-full overflow-hidden p-4">
                    <PlotlyChart
                      className="h-full w-full"
                      data={[
                        {
                          x: eventStudy.attention_shock.map((item) => `H+${item.horizon_days}`),
                          y: eventStudy.attention_shock.map((item) => item.avg_return_pct),
                          type: "bar",
                          name: "Attention",
                          marker: { color: CHART.shockGood, line: { width: 0 } },
                        },
                        {
                          x: eventStudy.bad_game_shock.map((item) => `H+${item.horizon_days}`),
                          y: eventStudy.bad_game_shock.map((item) => item.avg_return_pct),
                          type: "bar",
                          name: "Bad game",
                          marker: { color: CHART.shockBad, line: { width: 0 } },
                        },
                      ]}
                      layout={{
                        barmode: "group",
                        bargap: 0.25,
                        yaxis: { title: { text: "Avg return %" } },
                      }}
                    />
                  </div>
                </div>

                <div className="surface-card p-6 lg:col-span-6">
                  <h3 className="mb-4 border-b border-sand pb-3 font-display text-title-md text-bark">
                    Feature relationships
                  </h3>
                  <div className="max-h-[320px] space-y-2 overflow-y-auto pr-1">
                    {correlations.matrix
                      .filter(
                        (cell) =>
                          cell.x === "ret_next_close_to_close" &&
                          cell.y !== "ret_next_close_to_close"
                      )
                      .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
                      .slice(0, 8)
                      .map((cell) => (
                        <div
                          key={`${cell.x}-${cell.y}`}
                          className="flex justify-between rounded-xl bg-surface-container-low px-4 py-3 font-mono text-data-sm"
                        >
                          <span className="capitalize text-bark">
                            {cell.y.replaceAll("_", " ")}
                          </span>
                          <span
                            className={clsx(
                              "font-medium",
                              cell.value >= 0 ? "text-success" : "text-error"
                            )}
                          >
                            {cell.value.toFixed(3)}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {hasPoints && tab === "Final Findings" && (
              <div className="mb-12 grid grid-cols-1 gap-gutter lg:grid-cols-12">
                <article className="surface-card p-6 md:p-8 lg:col-span-8">
                  <h2 className="mb-4 border-b border-sand pb-3 font-display text-2xl text-bark">
                    Summary & analysis
                  </h2>
                  <p className="mb-6 leading-relaxed text-on-surface-variant">
                    {researchSummary.executive_summary}
                  </p>
                  <div className="space-y-3">
                    {findingsNarrative.map((line, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-3 rounded-xl bg-surface-container-low px-4 py-3 text-sm"
                      >
                        <span className="font-mono text-terracotta">{String(idx + 1).padStart(2, "0")}</span>
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-8 border-t border-sand pt-4 text-xs italic text-muted">
                    Educational research only. Findings are exploratory and do not constitute
                    financial advice.
                  </p>
                </article>

                <aside className="space-y-gutter lg:col-span-4">
                  <div className="surface-card p-6">
                    <h3 className="mb-4 border-b border-sand pb-3 font-display text-title-md text-bark">
                      Key findings
                    </h3>
                    <ul className="space-y-2 text-sm">
                      {researchSummary.key_findings.map((item, idx) => (
                        <li key={idx} className="rounded-xl bg-surface-container-low p-3">
                          {item}
                        </li>
                      ))}
                    </ul>
                    <p className="mb-2 mt-6 text-xs uppercase tracking-widest text-muted">
                      Limitations
                    </p>
                    <ul className="space-y-1.5 text-xs text-on-surface-variant">
                      {researchSummary.limitations.map((item, idx) => (
                        <li key={idx}>· {item}</li>
                      ))}
                    </ul>
                    <div className="mt-6 rounded-xl bg-amber/15 px-4 py-3 text-center">
                      <p className="text-xs uppercase tracking-widest text-cedar">Verdict</p>
                      <p className="font-display text-lg text-forest-deep">
                        {researchSummary.verdict.replaceAll("_", " ")}
                      </p>
                    </div>
                  </div>

                  {presentationMode && (
                    <div className="surface-card group overflow-hidden">
                      <div className="relative aspect-[21/9] w-full overflow-hidden">
                        <img
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                          alt="Sunlight through California redwood forest"
                          src="https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=1200&q=80&auto=format&fit=crop"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-forest-deep/70 via-forest-deep/20 to-transparent" />
                        <div className="absolute bottom-4 left-5 text-warm-white">
                          <p className="mb-1 text-xs uppercase tracking-widest opacity-80">
                            Golden hour
                          </p>
                          <p className="font-display text-sm italic">
                            &ldquo;The signal is the pattern.&rdquo;
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </aside>
              </div>
            )}
          </motion.section>
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-sand bg-warm-white/60 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-margin-page md:flex-row">
          <div className="font-display text-lg text-forest-deep">The Ohtani Factor</div>
          <div className="flex gap-6 text-sm text-muted">
            {["Methodology", "Privacy", "Terms", "Contact"].map((link) => (
              <a key={link} href="#" className="transition-colors hover:text-terracotta">
                {link}
              </a>
            ))}
          </div>
          <p className="font-mono text-xs text-muted">
            © 2026 Ohtani Factor Research
          </p>
        </div>
      </footer>
    </div>
  );
}
