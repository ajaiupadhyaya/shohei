from __future__ import annotations

import pandas as pd


def build_market_features(market_df: pd.DataFrame) -> pd.DataFrame:
    if market_df.empty:
        return market_df

    out = market_df.copy().sort_values(["asset", "date"]).reset_index(drop=True)
    by_asset = out.groupby("asset", group_keys=False)

    out["ret_1d_close_to_close"] = by_asset["adj_close"].pct_change()
    out["ret_open_to_close"] = (out["close"] - out["open"]) / out["open"]
    out["ret_next_open_to_close"] = by_asset["ret_open_to_close"].shift(-1)
    out["ret_next_close_to_close"] = by_asset["ret_1d_close_to_close"].shift(-1)

    out["prior_1d_return"] = by_asset["ret_1d_close_to_close"].shift(1)
    out["prior_5d_return"] = by_asset["adj_close"].pct_change(5).shift(1)
    out["prior_20d_return"] = by_asset["adj_close"].pct_change(20).shift(1)
    out["rolling_vol_20d"] = by_asset["ret_1d_close_to_close"].rolling(20).std().reset_index(level=0, drop=True)

    out["weekday"] = out["date"].dt.dayofweek
    out["month"] = out["date"].dt.month
    return out


def add_spy_control(market_features: pd.DataFrame) -> pd.DataFrame:
    if market_features.empty:
        return market_features
    out = market_features.copy()
    spy = (
        out[out["asset"] == "SPY"][["date", "ret_1d_close_to_close"]]
        .rename(columns={"ret_1d_close_to_close": "spy_ret_1d"})
    )
    out = out.merge(spy, on="date", how="left")
    return out
