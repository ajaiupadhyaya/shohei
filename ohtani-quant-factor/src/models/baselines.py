from __future__ import annotations

import numpy as np
import pandas as pd


def top_quantile_event_signal(df: pd.DataFrame, feature: str = "ohtani_index_simple", quantile: float = 0.8) -> pd.Series:
    threshold = df[feature].quantile(quantile)
    return (df[feature] >= threshold).astype(int)


def random_signal(df: pd.DataFrame, p: float = 0.2, seed: int = 42) -> pd.Series:
    return pd.Series(np.random.default_rng(seed).binomial(1, p, size=len(df)), index=df.index)


def momentum_signal(df: pd.DataFrame, col: str = "prior_5d_return") -> pd.Series:
    return (df[col] > 0).astype(int)
