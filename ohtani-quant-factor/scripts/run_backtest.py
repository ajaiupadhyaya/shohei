from __future__ import annotations

import json
import logging
import sys
from pathlib import Path

import pandas as pd

# Allow execution from either project root or parent directory.
PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.backtest.engine import run_backtest
from src.config import get_settings


logging.basicConfig(level=logging.INFO, format="[%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)


def main() -> None:
    settings = get_settings()
    path = settings.processed_dir / "feature_store.parquet"
    if not path.exists():
        raise FileNotFoundError("Run pipeline first: uv run python scripts/run_pipeline.py")

    df = pd.read_parquet(path)
    results = []
    all_trades = []

    for asset, group in df.groupby("asset"):
        bt, metrics = run_backtest(
            group.sort_values("signal_date"),
            signal_col="ohtani_index_simple",
            threshold=group["ohtani_index_simple"].quantile(0.8),
            long_short=False,
        )
        metrics["asset"] = asset
        results.append(metrics)
        all_trades.append(bt.assign(asset=asset))
        logger.info("%s Sharpe: %.3f", asset, metrics.get("sharpe", 0.0))

    results_df = pd.DataFrame(results).sort_values("sharpe", ascending=False)
    trades_df = pd.concat(all_trades, ignore_index=True) if all_trades else pd.DataFrame()

    results_df.to_csv(settings.processed_dir / "backtest_metrics.csv", index=False)
    trades_df.to_parquet(settings.processed_dir / "backtest_trades.parquet", index=False)
    (settings.reports_dir / "backtest_metrics.json").write_text(
        json.dumps(results_df.to_dict(orient="records"), indent=2),
        encoding="utf-8",
    )
    logger.info("Backtests complete for %d assets", len(results_df))


if __name__ == "__main__":
    main()
