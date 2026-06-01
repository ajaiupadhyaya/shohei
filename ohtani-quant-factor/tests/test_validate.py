import pandas as pd

from src.data.validate import validate_market


def test_validate_market_handles_duplicate_close_columns():
    df = pd.DataFrame(
        {
            "date": pd.date_range("2024-01-01", periods=3, freq="B"),
            "asset": ["SPY"] * 3,
            "close": [100.0, None, 102.0],
        }
    )
    # Force duplicate close columns so market["close"] returns a DataFrame.
    df["close_dup"] = [None, None, 101.0]
    df.columns = ["date", "asset", "close", "close"]

    out = validate_market(df)
    assert out["missing_close"] == 3
