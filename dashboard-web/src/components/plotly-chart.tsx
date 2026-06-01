"use client";

import dynamic from "next/dynamic";
import type { PlotParams } from "react-plotly.js";

const Plot = dynamic<PlotParams>(() => import("react-plotly.js"), { ssr: false });

type Props = {
  data: PlotParams["data"];
  layout?: PlotParams["layout"];
  config?: PlotParams["config"];
  className?: PlotParams["className"];
};

const defaultLayout: Partial<Plotly.Layout> = {
  paper_bgcolor: "transparent",
  plot_bgcolor: "transparent",
  margin: { l: 40, r: 24, t: 36, b: 40 },
  font: { color: "#d1d5db", family: "Inter, system-ui, sans-serif" },
  xaxis: { gridcolor: "#1f2937", zerolinecolor: "#1f2937", tickcolor: "#475569" },
  yaxis: { gridcolor: "#1f2937", zerolinecolor: "#1f2937", tickcolor: "#475569" },
  legend: { font: { color: "#d1d5db" } },
  hoverlabel: { bgcolor: "#0f172a", bordercolor: "#334155", font: { color: "#e2e8f0" } },
  hovermode: "x unified",
  transition: { duration: 450, easing: "cubic-in-out" },
};

const defaultConfig: Partial<Plotly.Config> = {
  displaylogo: false,
  responsive: true,
  scrollZoom: false,
  modeBarButtonsToRemove: ["select2d", "lasso2d", "autoScale2d", "toImage"],
};

export function PlotlyChart({ data, layout, config, className }: Props) {
  return (
    <div className={className}>
      <Plot
        data={data}
        layout={{ ...defaultLayout, ...layout }}
        config={{ ...defaultConfig, ...config }}
        useResizeHandler
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}
