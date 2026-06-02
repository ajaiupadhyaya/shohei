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
    const color = scaleLinear<string>().domain([-1, 0, 1]).range(["#A64D3B", "#F5F5F5", "#6B7D6A"]); // Rust, Parchment, Sage

    return { width, height, labels, xScale, yScale, color };
  }, [correlations.columns]);

  return (
    <div className="brutalist-card p-4">
      <div className="mb-3 flex items-center justify-between border-b-2 border-ink-border pb-2">
        <h3 className="font-label-caps text-label-caps text-[#1A1A1A]">D3 CORRELATION GRID</h3>
        <span className="font-data-sm text-data-sm text-[#444748]">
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
              rx={0}
              fill={chart.color(cell.value)}
              stroke={hovered && hovered.x === cell.x && hovered.y === cell.y ? "#1A1A1A" : "#FFFFFF"}
              strokeWidth={hovered && hovered.x === cell.x && hovered.y === cell.y ? 2 : 0.5}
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
              className="fill-[#1A1A1A] font-data-sm text-[9px]"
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
              className="fill-[#1A1A1A] font-data-sm text-[9px]"
            >
              {formatLabel(label)}
            </text>
          );
        })}
      </svg>
    </div>
  );
}
