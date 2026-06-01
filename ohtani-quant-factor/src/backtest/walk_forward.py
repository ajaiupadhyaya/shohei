from __future__ import annotations

import pandas as pd


def expanding_walk_forward_splits(
    df: pd.DataFrame,
    min_train_size: int = 120,
    test_size: int = 30,
) -> list[tuple[pd.Index, pd.Index]]:
    splits: list[tuple[pd.Index, pd.Index]] = []
    n = len(df)
    start = min_train_size
    while start + test_size <= n:
        train_idx = df.index[:start]
        test_idx = df.index[start : start + test_size]
        splits.append((train_idx, test_idx))
        start += test_size
    return splits
