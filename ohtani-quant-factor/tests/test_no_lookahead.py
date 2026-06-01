import pandas as pd

from src.features.ohtani_features import build_ohtani_features


def test_expanding_zscore_uses_past_only():
    df = pd.DataFrame(
        {
            "signal_date": pd.date_range("2024-01-01", periods=30, freq="D"),
            "game_date": pd.date_range("2024-01-01", periods=30, freq="D"),
            "home_runs": [0] * 29 + [5],
            "hits": [1] * 30,
            "rbi": [0] * 30,
            "runs": [0] * 30,
            "walks": [0] * 30,
            "stolen_bases": [0] * 30,
            "strikeouts": [1] * 30,
            "total_bases": [1] * 30,
            "plate_appearances": [4] * 30,
            "on_base_events": [1] * 30,
        }
    )
    out = build_ohtani_features(df)
    assert out["home_runs_z"].iloc[28] == 0 or pd.isna(out["home_runs_z"].iloc[28])
    assert out["home_runs_z"].iloc[29] > 0
