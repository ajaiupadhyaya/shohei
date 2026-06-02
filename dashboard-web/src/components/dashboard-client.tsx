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
    <div className="bg-parchment-bg text-on-surface font-body-md min-h-screen">
      {/* Top Navigation Bar */}
      <header className="bg-parchment-bg border-b-2 border-ink-border sticky top-0 z-50">
        <nav className="flex justify-between items-center w-full px-margin-page py-6 max-w-[1440px] mx-auto">
          <div className="font-headline-lg text-headline-lg font-bold text-tertiary">
            The Ohtani Factor
          </div>
          <div className="hidden md:flex gap-8 items-center">
            {tabs.slice(0, 4).map((item) => (
              <button
                key={item}
                onClick={() => setTab(item)}
                className={clsx(
                  "font-label-caps text-label-caps pb-1 transition-colors outline-none",
                  tab === item
                    ? "text-secondary border-b-2 border-secondary font-bold"
                    : "text-on-surface-variant hover:text-primary"
                )}
              >
                {item.replace("Ohtani ", "")}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden lg:flex items-center gap-2 border-2 border-ink-border px-4 py-2 bg-white">
              <span className="material-symbols-outlined text-data-muted text-[18px]">search</span>
              <input
                className="bg-transparent border-none focus:ring-0 font-data-sm text-data-sm w-32 outline-none"
                placeholder="Search signals..."
                type="text"
              />
            </div>
            <button
              onClick={() => alert("Connecting to execution pipeline...")}
              className="bg-primary text-on-primary px-6 py-2 font-label-caps text-label-caps border-2 border-ink-border hover:bg-secondary transition-colors"
            >
              Execute Trade
            </button>
            <div className="flex gap-4 items-center">
              <span className="material-symbols-outlined cursor-pointer hover:text-secondary">notifications</span>
              <span className="material-symbols-outlined cursor-pointer hover:text-secondary">account_circle</span>
            </div>
          </div>
        </nav>
      </header>

      <main className="max-w-[1440px] mx-auto px-margin-page py-stack-lg">
        {/* Hero Section */}
        <section className="mb-12">
          <div className="flex flex-col md:flex-row justify-between items-end mb-8 gap-6">
            <div className="max-w-3xl">
              <div className="font-label-caps text-label-caps text-secondary mb-2 uppercase">
                THE OHTANI FACTOR
              </div>
              <h1 className="font-headline-lg text-[64px] leading-none mb-4 italic font-bold">
                Quant Research Console
              </h1>
              <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
                A narrative-first view of the Ohtani signal experiment, designed for human interpretation as much as technical rigor. Data contract: <span className="font-data-sm font-bold">{manifest.schema_version}</span> | Updated {manifest.generated_at_utc}.
              </p>
            </div>
            <div className="text-right">
              <div className="font-label-caps text-label-caps mb-1">DATE WINDOW</div>
              <div className="font-data-sm text-data-sm font-bold bg-white border-2 border-ink-border px-3 py-1">
                {manifest.date_window.start} TO {manifest.date_window.end}
              </div>
              <button
                onClick={() => setPresentationMode((prev) => !prev)}
                className="mt-4 font-label-caps text-label-caps border-2 border-ink-border px-4 py-2 hover:bg-surface-container-high transition-colors bg-white"
              >
                {presentationMode ? "Hide media module" : "Show media module"}
              </button>
            </div>
          </div>

          {/* Analyst Note */}
          <div className="bg-secondary/10 border-l-4 border-secondary p-6 flex items-start gap-4 hard-shadow mb-12">
            <span className="material-symbols-outlined text-secondary mt-1 text-[24px]">sticky_note_2</span>
            <div>
              <div className="font-label-caps text-label-caps text-secondary mb-1 uppercase">Analyst Note</div>
              <p className="text-[18px] italic font-medium text-ink-border">
                &ldquo;{findingsNarrative[2]} We recommend focusing on asset risk/reward convexities in the backtest dashboard below.&rdquo;
              </p>
            </div>
          </div>
        </section>

        {/* Core Metrics Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-gutter mb-12">
          {/* Metric 1 */}
          <div className="brutalist-card p-6">
            <div className="font-label-caps text-label-caps text-on-surface-variant mb-4">TOP RISK-ADJUSTED ASSET</div>
            <div className="font-headline-lg text-[32px] text-primary mb-2 font-bold">{overview.headline.best_asset_by_sharpe}</div>
            <div className="font-data-sm text-data-sm text-success-sage font-bold flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">trending_up</span>
              Sharpe {overview.headline.best_sharpe.toFixed(3)}
            </div>
          </div>
          {/* Metric 2 */}
          <div className="brutalist-card p-6">
            <div className="font-label-caps text-label-caps text-on-surface-variant mb-4">CROSS-ASSET SHARPE</div>
            <div className={clsx(
              "font-headline-lg text-[32px] mb-2 font-bold",
              overview.headline.avg_sharpe >= 0 ? "text-success-sage" : "text-error-rust"
            )}>
              {overview.headline.avg_sharpe.toFixed(3)}
            </div>
            <div className="font-data-sm text-data-sm text-on-surface-variant">
              {confidenceLabel} across {manifest.assets.length} assets
            </div>
          </div>
          {/* Metric 3 */}
          <div className="brutalist-card p-6">
            <div className="font-label-caps text-label-caps text-on-surface-variant mb-4">AVG CUMULATIVE RETURN</div>
            <div className={clsx(
              "font-headline-lg text-[32px] mb-2 font-bold",
              overview.headline.avg_cumulative_return_pct >= 0 ? "text-success-sage" : "text-error-rust"
            )}>
              {pct(overview.headline.avg_cumulative_return_pct)}
            </div>
            <div className="font-data-sm text-data-sm text-on-surface-variant">Includes transaction costs</div>
          </div>
          {/* Metric 4 */}
          <div className="brutalist-card p-6 border-error-rust">
            <div className="font-label-caps text-label-caps text-on-surface-variant mb-4">LOWEST SHARPE ASSET</div>
            <div className="font-headline-lg text-[32px] text-primary mb-2 font-bold">{overview.headline.worst_asset_by_sharpe}</div>
            <div className="font-data-sm text-data-sm text-error-rust font-bold flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px]">trending_down</span>
              Sharpe {overview.headline.worst_sharpe.toFixed(3)}
            </div>
          </div>
        </section>

        {/* Module Tabs Selector */}
        <div className="flex flex-wrap items-center gap-2 mb-8 border-b-2 border-ink-border pb-6">
          <div className="font-label-caps text-label-caps mr-4 text-on-surface-variant">RESEARCH MODULES:</div>
          {tabs.map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              className={clsx(
                "px-4 py-1.5 font-label-caps text-label-caps border-2 border-ink-border transition-colors outline-none",
                tab === item
                  ? "bg-primary text-on-primary"
                  : "bg-white hover:bg-surface-container-high text-primary"
              )}
            >
              {item}
            </button>
          ))}
          <p className="font-data-sm text-data-sm text-on-surface-variant ml-auto italic hidden xl:block">
            {tabDescriptions[tab]}
          </p>
        </div>

        {/* Tab Animation wrapper */}
        <AnimatePresence mode="wait">
          <motion.section
            key={tab}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: prefersReducedMotion ? 0.08 : 0.22 }}
            className="grid gap-4 w-full"
          >
            {!hasPoints && (
              <div className="brutalist-card p-5 text-sm text-[#1A1A1A]">
                No time-series points found for <span className="font-semibold text-secondary">{asset}</span>. Select another asset to view charts.
              </div>
            )}

            {hasPoints && tab === "Overview" && (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter mb-6">
                  {/* Left Column (Charts) */}
                  <div className="lg:col-span-8 space-y-gutter">
                    {/* Strategy Chart */}
                    <div className="brutalist-card p-8">
                      <div className="flex justify-between items-start mb-8 border-b border-outline-variant pb-4">
                        <div>
                          <h2 className="font-title-md text-title-md font-bold mb-2">Equity vs Benchmark ({asset})</h2>
                          <p className="font-data-sm text-data-sm text-on-surface-variant">
                            Performance trajectory of signal-driven positioning relative to a passive baseline.
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <span className="material-symbols-outlined p-1 border border-ink-border bg-white cursor-pointer hover:bg-surface-container-low text-[18px]">zoom_in</span>
                          <span className="material-symbols-outlined p-1 border border-ink-border bg-white cursor-pointer hover:bg-surface-container-low text-[18px]">download</span>
                        </div>
                      </div>
                      <div className="h-[320px] w-full p-4 relative chart-grid border border-ink-border overflow-hidden bg-white">
                        <PlotlyChart
                          className="h-full w-full"
                          data={[
                            {
                              x: dates,
                              y: points.map((point) => point.equity_curve),
                              type: "scatter",
                              mode: "lines",
                              name: "Strategy",
                              line: { color: "#6B7D6A", width: 2.5 },
                            },
                            {
                              x: dates,
                              y: points.map((point) => point.benchmark_curve),
                              type: "scatter",
                              mode: "lines",
                              name: "Benchmark",
                              line: { color: "#B35C44", width: 1.8, dash: "dash" },
                            },
                          ]}
                          layout={{ yaxis: { title: { text: "Growth of $1" } } }}
                        />
                      </div>
                      <div className="flex gap-6 mt-6 justify-center">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-1.5 bg-success-sage"></div>
                          <span className="font-label-caps text-label-caps">STRATEGY</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-1.5 bg-secondary border-dashed border-t-2"></div>
                          <span className="font-label-caps text-label-caps">BENCHMARK</span>
                        </div>
                      </div>
                    </div>

                    {/* Drawdown Chart */}
                    <div className="brutalist-card p-8">
                      <div className="flex justify-between items-start mb-6 border-b border-outline-variant pb-4">
                        <div>
                          <h2 className="font-title-md text-title-md font-bold mb-2">Drawdown Profile</h2>
                          <p className="font-data-sm text-data-sm text-on-surface-variant">
                            Intra-period peak-to-trough decline analysis.
                          </p>
                        </div>
                      </div>
                      <div className="h-[220px] w-full p-4 relative chart-grid border border-ink-border overflow-hidden bg-white">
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
                              line: { color: "#B35C44", width: 2 },
                            },
                          ]}
                          layout={{ yaxis: { title: { text: "Drawdown %" } } }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right Column (Sidebar) */}
                  <div className="lg:col-span-4 space-y-gutter">
                    {/* Focus Asset Details */}
                    <div className="brutalist-card p-6 bg-primary text-on-primary hard-shadow">
                      <div className="font-label-caps text-label-caps text-data-muted mb-4">FOCUS ASSET</div>
                      <div className="relative mb-6">
                        <select
                          id="asset"
                          className="w-full bg-white text-ink-border border-2 border-ink-border px-4 py-3 font-title-md font-bold custom-select focus:ring-0 outline-none cursor-pointer"
                          value={asset}
                          onChange={(event) => setAsset(event.target.value)}
                        >
                          {manifest.assets.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </div>
                      {selectedAssetSummary && (
                        <div className="space-y-4 border-t border-surface-container/30 pt-6 font-data-sm">
                          <div className="font-label-caps text-label-caps text-data-muted mb-2">
                            {selectedAssetSummary.asset} SNAPSHOT
                          </div>
                          <div className="flex justify-between items-center py-2 border-b border-surface-container/10">
                            <span>Sharpe Ratio</span>
                            <span className={clsx(
                              "font-bold",
                              selectedAssetSummary.sharpe >= 0 ? "text-success-sage" : "text-error-rust"
                            )}>
                              {selectedAssetSummary.sharpe.toFixed(3)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center py-2 border-b border-surface-container/10">
                            <span>Sortino Ratio</span>
                            <span className="font-bold">{selectedAssetSummary.sortino.toFixed(3)}</span>
                          </div>
                          <div className="flex justify-between items-center py-2 border-b border-surface-container/10">
                            <span>Max Drawdown</span>
                            <span className="font-bold text-error-rust">
                              {pct(selectedAssetSummary.max_drawdown_pct)}
                            </span>
                          </div>
                          <div className="flex justify-between items-center py-2">
                            <span>Total Trades</span>
                            <span className="font-bold">{selectedAssetSummary.num_trades}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Asset Leaderboard */}
                    <div className="brutalist-card p-6 bg-white">
                      <h3 className="font-label-caps text-label-caps mb-6 border-b-2 border-ink-border pb-2">
                        ASSET LEADERBOARD
                      </h3>
                      <div className="space-y-3">
                        {overview.leaderboard.slice(0, 6).map((row, index) => (
                          <div
                            key={row.asset}
                            className={clsx(
                              "flex justify-between items-center p-3 border-l-4 font-data-sm transition-colors",
                              index === 0
                                ? "bg-success-sage/10 border-success-sage"
                                : "hover:bg-surface-container-low border-ink-border"
                            )}
                          >
                            <div className="font-bold">
                              #{index + 1} {row.asset}
                            </div>
                            <div className={row.sharpe >= 0 ? "text-success-sage" : "text-error-rust"}>
                              {row.sharpe.toFixed(3)}
                            </div>
                          </div>
                        ))}
                      </div>
                      <button
                        onClick={() => alert("Leaderboard contains " + manifest.assets.length + " assets.")}
                        className="w-full mt-6 py-2 font-label-caps text-label-caps border-2 border-ink-border hover:bg-ink-border hover:text-white transition-all bg-white text-primary"
                      >
                        View All Rankings
                      </button>
                    </div>
                  </div>
                </div>

                {/* Heatmap Row */}
                <section className="brutalist-card p-8 mb-6">
                  <div className="flex justify-between items-center mb-6 border-b border-outline-variant pb-4">
                    <div>
                      <h2 className="font-title-md text-title-md font-bold mb-2">Monthly Return Heatmap</h2>
                      <p className="font-data-sm text-data-sm text-on-surface-variant">
                        Compounded performance texture mapped across the signal timeline.
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 font-label-caps text-[10px]">
                        <span>-10%</span>
                        <div className="w-24 h-3 bg-gradient-to-r from-error-rust via-surface-container-high to-success-sage border border-ink-border"></div>
                        <span>+10%</span>
                      </div>
                    </div>
                  </div>
                  <div className="h-[240px] w-full p-4 relative border border-ink-border overflow-hidden bg-white">
                    <PlotlyChart
                      className="h-full w-full"
                      data={[{
                        x: monthly.x,
                        y: ["Monthly Return"],
                        z: monthly.z,
                        type: "heatmap",
                        colorscale: [
                          [0, "#A64D3B"], // Rust
                          [0.5, "#F5F5F5"], // Parchment
                          [1, "#6B7D6A"] // Sage
                        ],
                        colorbar: { title: { text: "%" } }
                      }]}
                      layout={{ margin: { l: 70, r: 24, t: 16, b: 60 } }}
                    />
                  </div>
                </section>
              </>
            )}

            {hasPoints && tab === "Ohtani Signal Engine" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter mb-6">
                <div className="lg:col-span-8 brutalist-card p-8">
                  <div className="flex justify-between items-start mb-6 border-b border-outline-variant pb-4">
                    <div>
                      <h2 className="font-title-md text-title-md font-bold mb-2">Ohtani Performance Index Timeline</h2>
                      <p className="font-data-sm text-data-sm text-on-surface-variant">
                        Daily signal intensity tracking Ohtani match performance overlays.
                      </p>
                    </div>
                  </div>
                  <div className="h-[380px] w-full p-4 relative chart-grid border border-ink-border overflow-hidden bg-white">
                    <PlotlyChart
                      className="h-full w-full"
                      data={[
                        {
                          x: dates,
                          y: points.map((point) => point.ohtani_index_simple),
                          type: "scatter",
                          mode: "lines",
                          name: "Index",
                          line: { color: "#1A1A1A", width: 2 },
                        },
                        {
                          x: points.filter((point) => point.attention_shock === 1).map((point) => point.signal_date),
                          y: points.filter((point) => point.attention_shock === 1).map((point) => point.ohtani_index_simple),
                          type: "scatter",
                          mode: "markers",
                          name: "Attention Shock",
                          marker: { color: "#6B7D6A", size: 10, symbol: "circle" },
                        },
                        {
                          x: points.filter((point) => point.bad_game_shock === 1).map((point) => point.signal_date),
                          y: points.filter((point) => point.bad_game_shock === 1).map((point) => point.ohtani_index_simple),
                          type: "scatter",
                          mode: "markers",
                          name: "Bad Game Shock",
                          marker: { color: "#A64D3B", size: 10, symbol: "x" },
                        },
                      ]}
                    />
                  </div>
                </div>

                <div className="lg:col-span-4 brutalist-card p-6 bg-white">
                  <h3 className="font-label-caps text-label-caps mb-4 border-b-2 border-ink-border pb-2">
                    TOP SIGNAL DAYS
                  </h3>
                  <div className="space-y-3 h-[380px] overflow-y-auto pr-1">
                    {topSignalDays.map((point) => (
                      <div
                        key={`${point.signal_date}-${point.ohtani_index_simple}`}
                        className="border border-ink-border p-3 text-xs bg-white hover:bg-surface-container-low transition-colors"
                      >
                        <div className="flex justify-between items-center font-bold mb-1">
                          <span className="font-data-sm">{point.signal_date}</span>
                          <span className="text-secondary">Idx: {point.ohtani_index_simple.toFixed(2)}</span>
                        </div>
                        <p className="text-on-surface-variant font-data-sm text-[11px] leading-tight mt-1">
                          HR: {point.home_runs} | Hits: {point.hits} | TB: {point.total_bases}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {hasPoints && tab === "Signal Research" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter mb-6">
                <div className="lg:col-span-6">
                  <D3CorrelationHeatmap correlations={correlations} />
                </div>
                <div className="lg:col-span-6 brutalist-card p-6 bg-white">
                  <div className="mb-4 border-b-2 border-ink-border pb-2">
                    <h3 className="font-label-caps text-label-caps text-[#1A1A1A]">SIGNAL VS NEXT-DAY RETURN</h3>
                  </div>
                  <div className="h-[360px] w-full border border-ink-border p-4 bg-white relative chart-grid overflow-hidden">
                    <PlotlyChart
                      className="h-full w-full"
                      data={[
                        {
                          x: points.map((point) => point.ohtani_index_simple),
                          y: points.map((point) => point.ret_next_close_to_close * 100),
                          type: "scattergl",
                          mode: "markers",
                          name: "Observations",
                          marker: { color: "#6B7D6A", opacity: 0.6, size: 6 },
                        },
                      ]}
                      layout={{
                        xaxis: { title: { text: "Ohtani Index (simple)" } },
                        yaxis: { title: { text: "Next Return %" } },
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {hasPoints && tab === "Backtest Lab" && (
              <>
                <div className="brutalist-card grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 p-6 bg-white mb-6">
                  <label className="border border-ink-border p-4 bg-parchment-bg font-label-caps text-[11px] font-bold flex flex-col justify-between">
                    <span>THRESHOLD ({scenarioThreshold.toFixed(2)})</span>
                    <input
                      type="range"
                      min={-0.5}
                      max={2}
                      step={0.05}
                      value={scenarioThreshold}
                      onChange={(event) => setScenarioThreshold(Number(event.target.value))}
                      className="mt-3 w-full accent-secondary cursor-pointer"
                    />
                  </label>
                  <label className="border border-ink-border p-4 bg-parchment-bg font-label-caps text-[11px] font-bold flex flex-col justify-between">
                    <span>TRANSACTION COST BPS ({costBps})</span>
                    <input
                      type="range"
                      min={0}
                      max={25}
                      step={1}
                      value={costBps}
                      onChange={(event) => setCostBps(Number(event.target.value))}
                      className="mt-3 w-full accent-secondary cursor-pointer"
                    />
                  </label>
                  <label className="border border-ink-border p-4 bg-parchment-bg font-label-caps text-[11px] font-bold flex flex-col justify-between">
                    <span>SLIPPAGE BPS ({slippageBps})</span>
                    <input
                      type="range"
                      min={0}
                      max={35}
                      step={1}
                      value={slippageBps}
                      onChange={(event) => setSlippageBps(Number(event.target.value))}
                      className="mt-3 w-full accent-secondary cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center gap-3 border border-ink-border p-4 bg-parchment-bg font-label-caps text-[11px] font-bold cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={longShort}
                      onChange={(event) => setLongShort(event.target.checked)}
                      className="accent-secondary h-4 w-4 border-2 border-ink-border"
                    />
                    <span>LONG / SHORT STRATEGY</span>
                  </label>
                </div>

                <div className="brutalist-card p-8 bg-white mb-6">
                  <div className="flex justify-between items-start mb-6 border-b border-outline-variant pb-4">
                    <div>
                      <h2 className="font-title-md text-title-md font-bold mb-2">Scenario Equity ({asset})</h2>
                      <p className="font-data-sm text-data-sm text-on-surface-variant">
                        Simulated compounding profile with customized transaction friction.
                      </p>
                    </div>
                  </div>
                  <div className="h-[340px] w-full p-4 relative chart-grid border border-ink-border overflow-hidden bg-white">
                    <PlotlyChart
                      className="h-full w-full"
                      data={[
                        {
                          x: dates,
                          y: scenario.strategyCurve,
                          type: "scatter",
                          mode: "lines",
                          name: "Scenario Strategy",
                          line: { color: "#6B7D6A", width: 2.5 },
                        },
                        {
                          x: dates,
                          y: scenario.benchmarkCurve,
                          type: "scatter",
                          mode: "lines",
                          name: "Benchmark",
                          line: { color: "#B35C44", width: 1.8, dash: "dash" },
                        },
                      ]}
                    />
                  </div>
                </div>
              </>
            )}

            {hasPoints && tab === "Model Explainability" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter mb-6">
                <div className="lg:col-span-6 brutalist-card p-6 bg-white">
                  <h3 className="font-label-caps text-label-caps mb-4 border-b border-outline-variant pb-2">
                    EVENT STUDY: ATTENTION VS BAD-GAME SHOCK
                  </h3>
                  <div className="h-[320px] w-full border border-ink-border p-4 bg-white relative chart-grid overflow-hidden">
                    <PlotlyChart
                      className="h-full w-full"
                      data={[
                        {
                          x: eventStudy.attention_shock.map((item) => `H+${item.horizon_days}`),
                          y: eventStudy.attention_shock.map((item) => item.avg_return_pct),
                          type: "bar",
                          name: "Attention Shock",
                          marker: { color: "#6B7D6A" },
                        },
                        {
                          x: eventStudy.bad_game_shock.map((item) => `H+${item.horizon_days}`),
                          y: eventStudy.bad_game_shock.map((item) => item.avg_return_pct),
                          type: "bar",
                          name: "Bad Game Shock",
                          marker: { color: "#A64D3B" },
                        },
                      ]}
                      layout={{ barmode: "group", yaxis: { title: { text: "Average Return %" } } }}
                    />
                  </div>
                </div>

                <div className="lg:col-span-6 brutalist-card p-6 bg-white">
                  <h3 className="font-label-caps text-label-caps mb-4 border-b border-outline-variant pb-2">
                    FEATURE RELATIONSHIPS TO TARGET
                  </h3>
                  <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                    {correlations.matrix
                      .filter((cell) => cell.x === "ret_next_close_to_close" && cell.y !== "ret_next_close_to_close")
                      .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
                      .slice(0, 8)
                      .map((cell) => (
                        <div
                          key={`${cell.x}-${cell.y}`}
                          className="flex justify-between border border-ink-border bg-parchment-bg px-4 py-3 font-data-sm text-sm"
                        >
                          <span className="capitalize">{cell.y.replaceAll("_", " ")}</span>
                          <span className={clsx(
                            "font-bold",
                            cell.value >= 0 ? "text-success-sage" : "text-error-rust"
                          )}>
                            {cell.value.toFixed(3)}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {hasPoints && tab === "Final Findings" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter mb-12">
                <article className="lg:col-span-8 brutalist-card p-8 bg-white">
                  <h2 className="font-title-md text-headline-lg mb-4 font-bold border-b border-outline-variant pb-2">
                    Professional Summary & Analysis
                  </h2>
                  <p className="text-body-md text-on-surface-variant leading-relaxed mb-6">
                    {researchSummary.executive_summary}
                  </p>
                  <div className="space-y-3">
                    {findingsNarrative.map((line, idx) => (
                      <div key={idx} className="border border-ink-border bg-parchment-bg px-4 py-3 font-data-sm text-sm flex gap-3 items-start">
                        <span className="font-bold text-secondary">0{idx + 1}.</span>
                        <span>{line}</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-8 text-xs text-data-muted italic border-t border-outline-variant pt-4">
                    Disclaimer: Educational research only. Findings are purely exploratory and do not constitute financial or investment advice.
                  </p>
                </article>

                <aside className="lg:col-span-4 space-y-gutter">
                  <div className="brutalist-card p-6 bg-white">
                    <h3 className="font-label-caps text-label-caps mb-4 border-b border-outline-variant pb-2">
                      KEY FINDINGS
                    </h3>
                    <ul className="space-y-3 font-data-sm text-xs">
                      {researchSummary.key_findings.map((item, idx) => (
                        <li key={idx} className="border border-ink-border bg-parchment-bg p-3">
                          {item}
                        </li>
                      ))}
                    </ul>
                    <h4 className="font-label-caps text-[10px] text-data-muted mt-6 mb-2">LIMITATIONS</h4>
                    <ul className="space-y-2 font-data-sm text-[11px] text-on-surface-variant">
                      {researchSummary.limitations.map((item, idx) => (
                        <li key={idx}>• {item}</li>
                      ))}
                    </ul>
                    <div className="mt-6 border-t-2 border-ink-border pt-4">
                      <p className="font-data-sm text-sm p-3 bg-secondary/10 border border-secondary text-secondary font-bold uppercase text-center">
                        Verdict: {researchSummary.verdict.replaceAll("_", " ")}
                      </p>
                    </div>
                  </div>

                  {presentationMode && (
                    <div className="brutalist-card overflow-hidden group border-2 border-ink-border hard-shadow">
                      <div className="w-full aspect-[21/9] overflow-hidden relative">
                        <img
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                          alt="Brutalist architectural console placeholder"
                          src="https://lh3.googleusercontent.com/aida-public/AB6AXuBtGd86hdJ6MZmA7RKEPrnU5Mxk0WVomWgau2tCGNBnYadDh1srlZfDLhqfSFuDWA7ZXKTR1FiCy4nNlG2bwamZaaJU8YhDdRZ64S3lFJsw9BRUSfPn0kBUWNbaKGQkVVL77aouQesfcFYVWqPDi9ev8FPld75uDJrO2JrhNY3H-vMYUxykc7X-HJ0oayXjsNJaJhBv6j7cRIbUM1-PsU2bIVCZxyiXRL97ucYJ23jpFte3ysbYGpGSylSR1W9rQTSD7rNItTSvKgE"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-ink-border to-transparent opacity-60"></div>
                        <div className="absolute bottom-4 left-4 text-white">
                          <div className="font-label-caps text-[10px] opacity-80 mb-1">VISUALIZING VOLATILITY</div>
                          <div className="font-title-md text-sm italic">&ldquo;The signal is the pattern.&rdquo;</div>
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
      <footer className="bg-white border-t-2 border-ink-border py-12 mt-16">
        <div className="max-w-[1440px] mx-auto px-margin-page flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="font-headline-lg text-headline-lg font-bold text-tertiary">
            The Ohtani Factor
          </div>
          <div className="flex gap-8">
            <a href="#" className="font-label-caps text-label-caps hover:text-secondary transition-colors text-primary font-bold">Methodology</a>
            <a href="#" className="font-label-caps text-label-caps hover:text-secondary transition-colors text-primary font-bold">Privacy</a>
            <a href="#" className="font-label-caps text-label-caps hover:text-secondary transition-colors text-primary font-bold">Terms</a>
            <a href="#" className="font-label-caps text-label-caps hover:text-secondary transition-colors text-primary font-bold">Contact</a>
          </div>
          <div className="font-data-sm text-data-sm text-on-surface-variant">
            © 2026 OHTANI FACTOR RESEARCH. ALL RIGHTS RESERVED.
          </div>
        </div>
      </footer>
    </div>
  );
}
