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
  margin: { l: 44, r: 24, t: 36, b: 44 },
  font: { color: "#3D3429", family: "var(--font-ibm-plex), monospace", size: 11 },
  xaxis: {
    gridcolor: "rgba(237, 228, 216, 0.8)",
    zerolinecolor: "rgba(61, 52, 41, 0.15)",
    tickcolor: "#6B6359",
    tickfont: { size: 10, color: "#6B6359" },
    linecolor: "rgba(61, 52, 41, 0.1)",
  },
  yaxis: {
    gridcolor: "rgba(237, 228, 216, 0.8)",
    zerolinecolor: "rgba(61, 52, 41, 0.15)",
    tickcolor: "#6B6359",
    tickfont: { size: 10, color: "#6B6359" },
    linecolor: "rgba(61, 52, 41, 0.1)",
  },
  legend: { font: { color: "#3D3429", family: "var(--font-dm-sans), sans-serif", size: 11 } },
  hoverlabel: {
    bgcolor: "#FDFAF6",
    bordercolor: "rgba(61, 52, 41, 0.12)",
    font: { color: "#3D3429", family: "var(--font-ibm-plex), monospace", size: 11 },
  },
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
