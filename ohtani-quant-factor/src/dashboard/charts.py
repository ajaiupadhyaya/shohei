from __future__ import annotations

import plotly.express as px
import plotly.graph_objects as go
import pandas as pd


def index_timeline(df: pd.DataFrame) -> go.Figure:
    return px.line(df, x="signal_date", y="ohtani_index_simple", title="Ohtani Performance Index")


def equity_curve(df: pd.DataFrame) -> go.Figure:
    fig = go.Figure()
    fig.add_trace(go.Scatter(x=df["signal_date"], y=df["equity_curve"], name="Strategy"))
    fig.add_trace(go.Scatter(x=df["signal_date"], y=df["benchmark_curve"], name="Benchmark"))
    fig.update_layout(title="Equity Curve vs Benchmark", xaxis_title="Date", yaxis_title="Growth of $1")
    return fig


def feature_correlation(df: pd.DataFrame, cols: list[str]) -> go.Figure:
    corr = df[cols].corr()
    return px.imshow(corr, text_auto=".2f", title="Feature Correlation Heatmap")
