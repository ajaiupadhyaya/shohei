from __future__ import annotations

import numpy as np
import pandas as pd


def information_coefficient(y_true: pd.Series, y_pred: pd.Series) -> float:
    if len(y_true) < 2:
        return 0.0
    return float(pd.Series(y_true).corr(pd.Series(y_pred), method="spearman"))


def hit_rate(y_true: pd.Series, y_pred: pd.Series) -> float:
    actual = np.sign(y_true)
    predicted = np.sign(y_pred)
    return float((actual == predicted).mean())


def regression_summary(y_true: pd.Series, y_pred: pd.Series) -> dict:
    err = y_true - y_pred
    mse = float((err**2).mean())
    mae = float(err.abs().mean())
    return {
        "mse": mse,
        "mae": mae,
        "ic": information_coefficient(y_true, y_pred),
        "hit_rate": hit_rate(y_true, y_pred),
    }
