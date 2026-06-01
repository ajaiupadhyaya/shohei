from __future__ import annotations

import pandas as pd


def build_feature_store(ohtani_features: pd.DataFrame, market_features: pd.DataFrame) -> pd.DataFrame:
    if ohtani_features.empty or market_features.empty:
        return pd.DataFrame()

    left = ohtani_features.copy()
    left["signal_date"] = pd.to_datetime(left["signal_date"])

    right = market_features.copy()
    right["date"] = pd.to_datetime(right["date"])

    merged = left.merge(right, left_on="signal_date", right_on="date", how="inner")
    merged = merged.sort_values(["asset", "signal_date"]).reset_index(drop=True)
    return merged
