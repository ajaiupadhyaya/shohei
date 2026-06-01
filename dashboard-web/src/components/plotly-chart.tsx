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
  font: { color: "#5a4432", family: "Inter, system-ui, sans-serif" },
  xaxis: { gridcolor: "#eadfce", zerolinecolor: "#e0d1bc", tickcolor: "#bfa890" },
  yaxis: { gridcolor: "#eadfce", zerolinecolor: "#e0d1bc", tickcolor: "#bfa890" },
  legend: { font: { color: "#5a4432" } },
  hoverlabel: { bgcolor: "#fff6ea", bordercolor: "#d5bea5", font: { color: "#4e3827" } },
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
