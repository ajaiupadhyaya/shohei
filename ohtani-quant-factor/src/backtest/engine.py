from __future__ import annotations

import pandas as pd

from .costs import apply_costs
from .metrics import summarize_returns


def make_positions(signal_score: pd.Series, threshold: float = 0.0, long_short: bool = False) -> pd.Series:
    if long_short:
        return signal_score.apply(lambda x: 1 if x > threshold else (-1 if x < -threshold else 0))
    return (signal_score > threshold).astype(int)


def run_backtest(
    df: pd.DataFrame,
    signal_col: str,
    target_ret_col: str = "ret_next_close_to_close",
    threshold: float = 0.0,
    long_short: bool = False,
    transaction_cost_bps: float = 2.0,
    slippage_bps: float = 5.0,
) -> tuple[pd.DataFrame, dict]:
    work = df.copy().sort_values("signal_date").reset_index(drop=True)
    work["position"] = make_positions(work[signal_col], threshold=threshold, long_short=long_short)
    work["strategy_return"] = apply_costs(
        returns=work[target_ret_col].fillna(0),
        positions=work["position"],
        transaction_cost_bps=transaction_cost_bps,
        slippage_bps=slippage_bps,
    )
    work["equity_curve"] = (1 + work["strategy_return"]).cumprod()
    work["benchmark_curve"] = (1 + work[target_ret_col].fillna(0)).cumprod()

    metrics = summarize_returns(
        strategy_returns=work["strategy_return"],
        benchmark_returns=work[target_ret_col].fillna(0),
    )
    metrics["exposure_pct"] = float((work["position"] != 0).mean())
    metrics["turnover"] = float(work["position"].diff().abs().fillna(work["position"].abs()).sum())
    metrics["num_trades"] = int((work["position"].diff().fillna(work["position"]) != 0).sum())
    return work, metrics
