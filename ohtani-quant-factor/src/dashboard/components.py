from __future__ import annotations

import streamlit as st


def kpi_row(metrics: dict) -> None:
    cols = st.columns(4)
    items = [
        ("Sharpe", metrics.get("sharpe", 0.0)),
        ("Max Drawdown", metrics.get("max_drawdown", 0.0)),
        ("Total Return", metrics.get("cumulative_return", 0.0)),
        ("Trades", metrics.get("num_trades", 0)),
    ]
    for col, (label, value) in zip(cols, items):
        with col:
            st.metric(label, f"{value:.3f}" if isinstance(value, float) else value)
