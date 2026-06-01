from __future__ import annotations

import numpy as np
import pandas as pd


def _safe_zscore_expanding(series: pd.Series, min_periods: int = 20) -> pd.Series:
    means = series.shift(1).expanding(min_periods=min_periods).mean()
    stds = series.shift(1).expanding(min_periods=min_periods).std(ddof=0).replace(0, np.nan)
    z = (series - means) / stds
    fallback = np.sign(series - means)
    return z.where(~z.isna(), fallback).fillna(0)


def build_ohtani_features(df: pd.DataFrame) -> pd.DataFrame:
    if df.empty:
        return df

    out = df.copy().sort_values("signal_date").reset_index(drop=True)

    for col in ["home_runs", "hits", "rbi", "runs", "walks", "stolen_bases", "strikeouts", "total_bases"]:
        if col not in out:
            out[col] = 0.0

    out["ohtani_index_simple"] = (
        2.0 * out["home_runs"]
        + 1.2 * out["hits"]
        + 0.8 * out["rbi"]
        + 0.8 * out["runs"]
        + 0.7 * out["walks"]
        + 0.7 * out["stolen_bases"]
        - 0.5 * out["strikeouts"]
    )

    z_inputs = ["home_runs", "hits", "rbi", "runs", "walks", "strikeouts", "total_bases"]
    for col in z_inputs:
        out[f"{col}_z"] = _safe_zscore_expanding(out[col].astype(float))
    out["ohtani_index_z"] = (
        1.7 * out["home_runs_z"].fillna(0)
        + 1.1 * out["hits_z"].fillna(0)
        + 0.9 * out["rbi_z"].fillna(0)
        + 0.8 * out["runs_z"].fillna(0)
        + 0.6 * out["walks_z"].fillna(0)
        - 0.5 * out["strikeouts_z"].fillna(0)
        + 1.1 * out["total_bases_z"].fillna(0)
    )

    out["attention_shock"] = (
        (out["home_runs"] >= 2)
        | (out["total_bases"] >= 8)
        | (out.get("pitching_strikeouts", 0) >= 10)
    ).astype(int)
    out["bad_game_shock"] = ((out["strikeouts"] >= 3) & (out["hits"] == 0)).astype(int)

    out["rolling_3_game_index"] = out["ohtani_index_simple"].rolling(3, min_periods=1).mean()
    out["rolling_5_game_index"] = out["ohtani_index_simple"].rolling(5, min_periods=1).mean()
    out["rolling_10_game_index"] = out["ohtani_index_simple"].rolling(10, min_periods=1).mean()
    out["rolling_3_game_hr"] = out["home_runs"].rolling(3, min_periods=1).sum()
    out["rolling_5_game_total_bases"] = out["total_bases"].rolling(5, min_periods=1).sum()
    on_base_events = (
        out["on_base_events"]
        if "on_base_events" in out.columns
        else (out["hits"] + out["walks"])
    )
    plate_appearances = (
        out["plate_appearances"]
        if "plate_appearances" in out.columns
        else pd.Series([1] * len(out), index=out.index)
    )
    out["rolling_10_game_ops_proxy"] = (
        on_base_events.rolling(10, min_periods=1).sum()
        + out["total_bases"].rolling(10, min_periods=1).sum()
    ) / plate_appearances.rolling(10, min_periods=1).sum().replace(0, np.nan)

    if "game_date" in out.columns:
        out["game_date"] = pd.to_datetime(out["game_date"])
        out["days_since_last_game"] = out["game_date"].diff().dt.days.fillna(0)
        out["games_in_last_7_days"] = out["game_date"].apply(
            lambda d: ((out["game_date"] <= d) & (out["game_date"] > d - pd.Timedelta(days=7))).sum()
        )
    else:
        out["days_since_last_game"] = 0
        out["games_in_last_7_days"] = 1
    return out
