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
  font: { color: "#1A1A1A", family: "var(--font-jetbrains), monospace", size: 11 },
  xaxis: { gridcolor: "#E5E5E5", zerolinecolor: "#1A1A1A", tickcolor: "#1A1A1A", tickfont: { size: 10 } },
  yaxis: { gridcolor: "#E5E5E5", zerolinecolor: "#1A1A1A", tickcolor: "#1A1A1A", tickfont: { size: 10 } },
  legend: { font: { color: "#1A1A1A", family: "var(--font-jetbrains), monospace" } },
  hoverlabel: { bgcolor: "#ffffff", bordercolor: "#1A1A1A", font: { color: "#1A1A1A", family: "var(--font-jetbrains), monospace" } },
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
