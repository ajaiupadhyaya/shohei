from __future__ import annotations

import json
from pathlib import Path

import pandas as pd


def _missing_count(frame: pd.DataFrame, column: str) -> int:
    if column not in frame.columns:
        return 0
    values = frame[column]
    if isinstance(values, pd.DataFrame):
        return int(values.isna().sum().sum())
    return int(values.isna().sum())


def validate_games(games: pd.DataFrame) -> dict:
    return {
        "rows": int(len(games)),
        "duplicate_game_dates": int(games.duplicated(subset=["game_date"]).sum()) if "game_date" in games else 0,
        "missing_game_date": int(games["game_date"].isna().sum()) if "game_date" in games else 0,
    }


def validate_market(market: pd.DataFrame) -> dict:
    return {
        "rows": int(len(market)),
        "assets": sorted(market["asset"].dropna().unique().tolist()) if "asset" in market else [],
        "missing_dates": _missing_count(market, "date"),
        "missing_close": _missing_count(market, "close"),
    }


def write_validation_report(path: Path, games: pd.DataFrame, market: pd.DataFrame) -> None:
    report = {
        "games": validate_games(games),
        "market": validate_market(market),
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(report, indent=2), encoding="utf-8")
