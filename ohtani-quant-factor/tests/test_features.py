import pandas as pd

from src.features.market_features import build_market_features
from src.features.ohtani_features import build_ohtani_features


def test_ohtani_index_simple_exists():
    df = pd.DataFrame(
        {
            "signal_date": pd.date_range("2024-01-01", periods=5, freq="D"),
            "game_date": pd.date_range("2024-01-01", periods=5, freq="D"),
            "home_runs": [0, 1, 0, 2, 0],
            "hits": [1, 2, 1, 3, 1],
            "rbi": [0, 1, 0, 2, 0],
            "runs": [0, 1, 1, 2, 1],
            "walks": [0, 0, 1, 0, 0],
            "stolen_bases": [0, 0, 0, 1, 0],
            "strikeouts": [1, 1, 2, 0, 1],
            "total_bases": [1, 4, 1, 8, 1],
            "plate_appearances": [4, 4, 4, 5, 4],
            "on_base_events": [1, 2, 2, 3, 1],
        }
    )
    out = build_ohtani_features(df)
    assert "ohtani_index_simple" in out.columns


def test_market_features_returns_present():
    mkt = pd.DataFrame(
        {
            "date": pd.date_range("2024-01-01", periods=10, freq="B"),
            "asset": ["SPY"] * 10,
            "open": [100 + i for i in range(10)],
            "high": [101 + i for i in range(10)],
            "low": [99 + i for i in range(10)],
            "close": [100 + i for i in range(10)],
            "adj_close": [100 + i for i in range(10)],
            "volume": [1000000] * 10,
        }
    )
    out = build_market_features(mkt)
    assert "ret_next_close_to_close" in out.columns
