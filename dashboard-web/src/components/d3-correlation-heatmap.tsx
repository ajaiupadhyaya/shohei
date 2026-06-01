"use client";

import { useMemo, useState } from "react";
import { scaleBand, scaleLinear } from "d3-scale";

import type { Correlations } from "@/types/dashboard";

type Props = {
  correlations: Correlations;
};

function formatLabel(label: string): string {
  return label
    .replaceAll("_", " ")
    .replace("ret next close to close", "next return")
    .replace("ohtani index", "Ohtani index");
}

export function D3CorrelationHeatmap({ correlations }: Props) {
  const [hovered, setHovered] = useState<{
    x: string;
    y: string;
    value: number;
  } | null>(null);

  const chart = useMemo(() => {
    const size = 440;
    const margin = { top: 84, right: 10, bottom: 10, left: 150 };
    const width = size;
    const height = size;
    const labels = correlations.columns;

    const xScale = scaleBand(labels, [margin.left, width - margin.right]).padding(0.05);
    const yScale = scaleBand(labels, [margin.top, height - margin.bottom]).padding(0.05);
    const color = scaleLinear<string>().domain([-1, 0, 1]).range(["#6d28d9", "#111827", "#14b8a6"]);

    return { width, height, labels, xScale, yScale, color };
  }, [correlations.columns]);

  return (
    <div className="rounded-3xl border border-slate-800/80 bg-slate-950/60 p-4 shadow-[0_20px_80px_-36px_rgba(56,189,248,0.25)] backdrop-blur">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-100">D3 correlation grid</h3>
        <span className="text-xs text-slate-400">
          {hovered ? `${formatLabel(hovered.y)} vs ${formatLabel(hovered.x)}: ${hovered.value.toFixed(3)}` : "Hover a cell"}
        </span>
      </div>
      <svg
        viewBox={`0 0 ${chart.width} ${chart.height}`}
        className="w-full"
        role="img"
        aria-label="Correlation heatmap"
      >
        {correlations.matrix.map((cell) => {
          const x = chart.xScale(cell.x);
          const y = chart.yScale(cell.y);
          if (x === undefined || y === undefined) {
            return null;
          }
          return (
            <rect
              key={`${cell.x}-${cell.y}`}
              x={x}
              y={y}
              width={chart.xScale.bandwidth()}
              height={chart.yScale.bandwidth()}
              rx={4}
              fill={chart.color(cell.value)}
              stroke={hovered && hovered.x === cell.x && hovered.y === cell.y ? "#e2e8f0" : "#0f172a"}
              strokeWidth={hovered && hovered.x === cell.x && hovered.y === cell.y ? 1.2 : 0.3}
              opacity={hovered && hovered.x === cell.x && hovered.y === cell.y ? 1 : 0.92}
              onMouseEnter={() => setHovered(cell)}
              onMouseLeave={() => setHovered(null)}
            />
          );
        })}

        {chart.labels.map((label) => {
          const x = chart.xScale(label);
          if (x === undefined) {
            return null;
          }
          return (
            <text
              key={`x-${label}`}
              x={x + chart.xScale.bandwidth() / 2}
              y={60}
              textAnchor="end"
              transform={`rotate(-35 ${x + chart.xScale.bandwidth() / 2} 60)`}
              className="fill-slate-400 text-[10px]"
            >
              {formatLabel(label)}
            </text>
          );
        })}

        {chart.labels.map((label) => {
          const y = chart.yScale(label);
          if (y === undefined) {
            return null;
          }
          return (
            <text
              key={`y-${label}`}
              x={140}
              y={y + chart.yScale.bandwidth() / 2 + 3}
              textAnchor="end"
              className="fill-slate-400 text-[10px]"
            >
              {formatLabel(label)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
