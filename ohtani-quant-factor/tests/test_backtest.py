import pandas as pd

from src.backtest.engine import run_backtest


def test_run_backtest_outputs_metrics_and_curves():
    df = pd.DataFrame(
        {
            "signal_date": pd.date_range("2024-01-01", periods=30, freq="B"),
            "ohtani_index_simple": [0.0] * 10 + [1.0] * 10 + [2.0] * 10,
            "ret_next_close_to_close": [0.001] * 30,
        }
    )
    bt, metrics = run_backtest(df, signal_col="ohtani_index_simple", threshold=0.5)
    assert "equity_curve" in bt.columns
    assert "num_trades" in metrics
