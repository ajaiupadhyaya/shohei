from __future__ import annotations

import pandas as pd


def apply_costs(
    returns: pd.Series,
    positions: pd.Series,
    transaction_cost_bps: float = 2.0,
    slippage_bps: float = 5.0,
) -> pd.Series:
    turnover = positions.diff().abs().fillna(positions.abs())
    total_cost = turnover * ((transaction_cost_bps + slippage_bps) / 10000.0)
    return returns * positions - total_cost
