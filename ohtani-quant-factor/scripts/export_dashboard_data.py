from __future__ import annotations

import json
from dataclasses import asdict, dataclass
from datetime import UTC, datetime
from pathlib import Path

import pandas as pd


@dataclass
class InputPaths:
    feature_store: Path
    backtest_metrics: Path
    backtest_trades: Path
    validation_report: Path | None


def _resolve_input_paths() -> InputPaths:
    workspace_root = Path(__file__).resolve().parents[2]
    project_root = Path(__file__).resolve().parents[1]

    candidates = [
        workspace_root / "data" / "processed",
        project_root / "data" / "processed",
    ]
    report_candidates = [
        workspace_root / "reports" / "validation_report.json",
        project_root / "reports" / "validation_report.json",
    ]

    resolved_processed = None
    for candidate in candidates:
        if (candidate / "feature_store.parquet").exists():
            resolved_processed = candidate
            break

    if resolved_processed is None:
        raise FileNotFoundError(
            "Could not find feature_store.parquet in workspace or project data/processed directories."
        )

    validation_report = None
    for candidate in report_candidates:
        if candidate.exists():
            validation_report = candidate
            break

    return InputPaths(
        feature_store=resolved_processed / "feature_store.parquet",
        backtest_metrics=resolved_processed / "backtest_metrics.csv",
        backtest_trades=resolved_processed / "backtest_trades.parquet",
        validation_report=validation_report,
    )


def _pct(num: float) -> float:
    return round(float(num) * 100.0, 4)


def _to_date_string(value: object) -> str:
    return pd.to_datetime(value).strftime("%Y-%m-%d")


def _build_overview(metrics_df: pd.DataFrame, trades_df: pd.DataFrame) -> dict:
    sorted_by_sharpe = metrics_df.sort_values("sharpe", ascending=False).reset_index(drop=True)
    best = sorted_by_sharpe.iloc[0].to_dict()
    worst = sorted_by_sharpe.iloc[-1].to_dict()
    avg_sharpe = float(metrics_df["sharpe"].mean())
    avg_return = float(metrics_df["cumulative_return"].mean())

    latest_rows = (
        trades_df.sort_values("signal_date")
        .groupby("asset", as_index=False)
        .tail(1)[["asset", "equity_curve", "benchmark_curve"]]
        .copy()
    )
    latest_rows["excess_equity"] = latest_rows["equity_curve"] - latest_rows["benchmark_curve"]
    excess_sorted = latest_rows.sort_values("excess_equity", ascending=False)

    return {
        "headline": {
            "best_asset_by_sharpe": best["asset"],
            "best_sharpe": round(float(best["sharpe"]), 4),
            "worst_asset_by_sharpe": worst["asset"],
            "worst_sharpe": round(float(worst["sharpe"]), 4),
            "avg_sharpe": round(avg_sharpe, 4),
            "avg_cumulative_return_pct": _pct(avg_return),
        },
        "leaderboard": [
            {
                "asset": row["asset"],
                "sharpe": round(float(row["sharpe"]), 4),
                "cumulative_return_pct": _pct(row["cumulative_return"]),
                "max_drawdown_pct": _pct(row["max_drawdown"]),
                "sortino": round(float(row["sortino"]), 4),
                "turnover": round(float(row["turnover"]), 4),
                "num_trades": int(row["num_trades"]),
            }
            for _, row in sorted_by_sharpe.iterrows()
        ],
        "excess_equity_ranking": [
            {
                "asset": row["asset"],
                "strategy_terminal_equity": round(float(row["equity_curve"]), 4),
                "benchmark_terminal_equity": round(float(row["benchmark_curve"]), 4),
                "excess_equity": round(float(row["excess_equity"]), 4),
            }
            for _, row in excess_sorted.iterrows()
        ],
    }


def _build_asset_timeseries(trades_df: pd.DataFrame) -> dict:
    output: dict[str, dict[str, object]] = {}
    fields = [
        "signal_date",
        "home_runs",
        "hits",
        "total_bases",
        "ohtani_index_simple",
        "ohtani_index_z",
        "attention_shock",
        "bad_game_shock",
        "position",
        "ret_next_close_to_close",
        "strategy_return",
        "equity_curve",
        "benchmark_curve",
    ]

    for asset, group in trades_df.sort_values("signal_date").groupby("asset"):
        compact = group[fields].copy()
        compact["signal_date"] = compact["signal_date"].map(_to_date_string)
        compact["attention_shock"] = compact["attention_shock"].astype(int)
        compact["bad_game_shock"] = compact["bad_game_shock"].astype(int)
        compact["position"] = compact["position"].astype(int)
        output[asset] = {
            "date_range": {
                "start": compact["signal_date"].iloc[0],
                "end": compact["signal_date"].iloc[-1],
            },
            "rows": len(compact),
            "points": compact.to_dict(orient="records"),
        }
    return output


def _build_correlations(feature_df: pd.DataFrame) -> dict:
    selected = [
        "ohtani_index_simple",
        "ohtani_index_z",
        "attention_shock",
        "bad_game_shock",
        "rolling_3_game_index",
        "rolling_10_game_index",
        "prior_1d_return",
        "rolling_vol_20d",
        "ret_next_close_to_close",
    ]
    cols = [col for col in selected if col in feature_df.columns]
    corr = feature_df[cols].corr()
    records: list[dict[str, object]] = []
    for row_name in corr.index:
        for col_name in corr.columns:
            records.append(
                {
                    "x": row_name,
                    "y": col_name,
                    "value": round(float(corr.loc[row_name, col_name]), 4),
                }
            )
    return {"columns": cols, "matrix": records}


def _build_event_study(feature_df: pd.DataFrame) -> dict:
    df = feature_df.sort_values(["asset", "signal_date"]).copy()

    for horizon in range(1, 6):
        df[f"h{horizon}"] = df.groupby("asset")["ret_next_close_to_close"].shift(-(horizon - 1))

    def aggregate(flag_col: str) -> list[dict[str, object]]:
        flagged = df[df[flag_col] == 1]
        if flagged.empty:
            return []

        out: list[dict[str, object]] = []
        for horizon in range(1, 6):
            col = f"h{horizon}"
            sample = flagged[col].dropna()
            out.append(
                {
                    "horizon_days": horizon,
                    "avg_return_pct": _pct(sample.mean()) if not sample.empty else 0.0,
                    "median_return_pct": _pct(sample.median()) if not sample.empty else 0.0,
                    "observations": int(sample.shape[0]),
                }
            )
        return out

    return {
        "attention_shock": aggregate("attention_shock"),
        "bad_game_shock": aggregate("bad_game_shock"),
    }


def _build_research_summary(metrics_df: pd.DataFrame) -> dict:
    sorted_df = metrics_df.sort_values("sharpe", ascending=False).reset_index(drop=True)
    positive_sharpe = int((metrics_df["sharpe"] > 0).sum())
    total_assets = int(metrics_df["asset"].nunique())
    best_row = sorted_df.iloc[0]
    worst_row = sorted_df.iloc[-1]
    avg_return = float(metrics_df["cumulative_return"].mean())
    median_return = float(metrics_df["cumulative_return"].median())
    avg_drawdown = float(metrics_df["max_drawdown"].mean())
    win_rate = positive_sharpe / total_assets if total_assets > 0 else 0

    if win_rate >= 0.5 and best_row["sharpe"] > 1.0:
        verdict = "selective_positive_signal"
    elif positive_sharpe == 0:
        verdict = "no_evidence_of_edge"
    else:
        verdict = "weak_and_asset_specific_signal"

    return {
        "status": "completed_with_real_results",
        "executive_summary": (
            "This research pipeline tested whether Ohtani performance features map to next-session returns "
            f"across {total_assets} proxy assets under cost-aware assumptions. The distribution of results is mixed "
            f"({positive_sharpe}/{total_assets} assets with positive Sharpe), indicating asset-specific behavior "
            "rather than broad, robust alpha."
        ),
        "key_findings": [
            f"{positive_sharpe} of {total_assets} assets produced positive Sharpe ratios under the baseline rule.",
            f"Top baseline Sharpe: {best_row['asset']} ({best_row['sharpe']:.3f}).",
            f"Weakest baseline Sharpe: {worst_row['asset']} ({worst_row['sharpe']:.3f}).",
            f"Average cumulative return: {avg_return:.2%}; median cumulative return: {median_return:.2%}.",
            f"Average max drawdown across assets: {avg_drawdown:.2%}.",
            "Results include transaction costs and slippage via the project backtest engine.",
            "Observed effects should be treated as exploratory and non-causal.",
        ],
        "limitations": [
            "Signal quality is unstable across assets and likely regime-dependent.",
            "Proxy assets are only indirectly related to baseball-driven attention and sentiment.",
            "Daily bars are a coarse execution proxy and may overstate implementability.",
            "Multiple-testing and small-sample risks remain meaningful.",
        ],
        "verdict": verdict,
    }


def export_dashboard_data() -> Path:
    input_paths = _resolve_input_paths()

    feature_df = pd.read_parquet(input_paths.feature_store)
    metrics_df = pd.read_csv(input_paths.backtest_metrics)
    trades_df = pd.read_parquet(input_paths.backtest_trades)

    feature_df["signal_date"] = pd.to_datetime(feature_df["signal_date"])
    trades_df["signal_date"] = pd.to_datetime(trades_df["signal_date"])

    output_dir = Path(__file__).resolve().parents[2] / "dashboard-data" / "latest"
    output_dir.mkdir(parents=True, exist_ok=True)

    generated_at = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    run_metadata = {
        "generated_at_utc": generated_at,
        "schema_version": "v1",
        "input_paths": {
            "feature_store": str(input_paths.feature_store),
            "backtest_metrics": str(input_paths.backtest_metrics),
            "backtest_trades": str(input_paths.backtest_trades),
            "validation_report": str(input_paths.validation_report) if input_paths.validation_report else None,
        },
        "input_file_mtime_utc": {
            key: datetime.fromtimestamp(value.stat().st_mtime, UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
            for key, value in asdict(input_paths).items()
            if value is not None
        },
        "row_counts": {
            "feature_store": int(feature_df.shape[0]),
            "backtest_metrics": int(metrics_df.shape[0]),
            "backtest_trades": int(trades_df.shape[0]),
        },
        "assets": sorted(metrics_df["asset"].dropna().unique().tolist()),
        "date_window": {
            "start": _to_date_string(feature_df["signal_date"].min()),
            "end": _to_date_string(feature_df["signal_date"].max()),
        },
    }

    write_payloads = {
        "manifest.json": run_metadata,
        "overview.json": _build_overview(metrics_df, trades_df),
        "asset_timeseries.json": _build_asset_timeseries(trades_df),
        "correlations.json": _build_correlations(feature_df),
        "event_study.json": _build_event_study(feature_df),
        "research_summary.json": _build_research_summary(metrics_df),
    }

    if input_paths.validation_report and input_paths.validation_report.exists():
        write_payloads["validation_report.json"] = json.loads(input_paths.validation_report.read_text(encoding="utf-8"))

    for filename, payload in write_payloads.items():
        (output_dir / filename).write_text(json.dumps(payload, indent=2), encoding="utf-8")

    return output_dir


if __name__ == "__main__":
    export_path = export_dashboard_data()
    print(f"Exported dashboard artifacts to {export_path}")
