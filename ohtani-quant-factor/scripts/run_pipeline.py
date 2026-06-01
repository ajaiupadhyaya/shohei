from __future__ import annotations

import logging
import sys
from pathlib import Path

import pandas as pd

# Allow execution from either project root or parent directory.
PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.config import get_settings
from src.data.calendar_align import (
    aggregate_by_signal_date,
    align_games_to_signal_dates,
    get_trading_sessions,
)
from src.data.fetch_baseball import BaseballFetcher
from src.data.fetch_market import fetch_market_data
from src.data.validate import write_validation_report
from src.features.feature_store import build_feature_store
from src.features.market_features import add_spy_control, build_market_features
from src.features.ohtani_features import build_ohtani_features


logging.basicConfig(level=logging.INFO, format="[%(levelname)s] %(message)s")
logger = logging.getLogger(__name__)


def main() -> None:
    settings = get_settings()
    logger.info("Fetching baseball data...")
    games = BaseballFetcher(
        batter_id=settings.ohtani_batter_id,
        start_date=settings.start_date,
        end_date=settings.end_date,
        include_pitching=settings.use_pitching_data,
    ).fetch()
    games.to_parquet(settings.raw_dir / "ohtani_games.parquet", index=False)

    logger.info("Fetching market data...")
    market_raw = fetch_market_data(settings.assets, settings.start_date, settings.end_date)
    market_raw.to_parquet(settings.raw_dir / "market_data.parquet", index=False)

    write_validation_report(settings.reports_dir / "validation_report.json", games, market_raw)

    logger.info("Aligning signal dates...")
    sessions = get_trading_sessions(settings.start_date, settings.end_date)
    aligned = align_games_to_signal_dates(games, sessions)
    aligned = aggregate_by_signal_date(aligned)
    aligned.to_parquet(settings.interim_dir / "ohtani_aligned.parquet", index=False)

    logger.info("Building features...")
    ohtani_feats = build_ohtani_features(aligned)
    market_feats = add_spy_control(build_market_features(market_raw))
    feature_store = build_feature_store(ohtani_feats, market_feats)

    for col in ["signal_date", "date", "game_date"]:
        if col in feature_store.columns:
            feature_store[col] = pd.to_datetime(feature_store[col])

    feature_store.to_parquet(settings.processed_dir / "feature_store.parquet", index=False)
    logger.info("Pipeline complete. Rows: %d", len(feature_store))


if __name__ == "__main__":
    main()
