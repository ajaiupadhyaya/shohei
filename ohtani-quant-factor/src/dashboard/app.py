from __future__ import annotations

import json
import sys
from pathlib import Path

import pandas as pd
import streamlit as st

# Allow launching from different working directories.
PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.backtest.engine import run_backtest
from src.dashboard.charts import equity_curve, feature_correlation, index_timeline
from src.dashboard.components import kpi_row
from src.dashboard.theme import inject_theme


def _load_dataset() -> pd.DataFrame:
    path = Path("data/processed/feature_store.parquet")
    if not path.exists():
        return pd.DataFrame()
    return pd.read_parquet(path)


def main() -> None:
    st.set_page_config(page_title="The Ohtani Factor", layout="wide")
    st.markdown(inject_theme(), unsafe_allow_html=True)

    st.title("The Ohtani Factor")
    st.caption("Testing whether baseball greatness contains tradable market signal.")

    df = _load_dataset()
    if df.empty:
        st.warning("Run `uv run python scripts/run_pipeline.py` first.")
        return

    assets = sorted(df["asset"].dropna().unique())
    selected_asset = st.sidebar.selectbox("Asset", assets)
    threshold = st.sidebar.slider("Signal threshold", -1.0, 3.0, 0.0, 0.1)
    long_short = st.sidebar.toggle("Long/Short", value=False)

    scoped = df[df["asset"] == selected_asset].copy()
    bt_df, metrics = run_backtest(
        scoped,
        signal_col="ohtani_index_simple",
        threshold=threshold,
        long_short=long_short,
    )

    tab1, tab2, tab3, tab4 = st.tabs(
        ["Overview", "Ohtani Performance Engine", "Signal Research", "Backtest Lab"]
    )

    with tab1:
        kpi_row(metrics)
        st.plotly_chart(equity_curve(bt_df), use_container_width=True)

    with tab2:
        st.plotly_chart(index_timeline(scoped), use_container_width=True)
        top_games = scoped.nlargest(10, "ohtani_index_simple")[
            ["signal_date", "home_runs", "hits", "total_bases", "ohtani_index_simple"]
        ]
        st.dataframe(top_games, use_container_width=True)

    with tab3:
        cols = [c for c in ["ohtani_index_simple", "ohtani_index_z", "prior_1d_return", "ret_next_close_to_close"] if c in scoped]
        if len(cols) >= 2:
            st.plotly_chart(feature_correlation(scoped, cols), use_container_width=True)
        st.scatter_chart(scoped, x="ohtani_index_simple", y="ret_next_close_to_close")

    with tab4:
        st.dataframe(pd.DataFrame([metrics]), use_container_width=True)
        st.download_button(
            "Download Metrics JSON",
            data=json.dumps(metrics, indent=2),
            file_name=f"{selected_asset}_metrics.json",
            mime="application/json",
        )


if __name__ == "__main__":
    main()
