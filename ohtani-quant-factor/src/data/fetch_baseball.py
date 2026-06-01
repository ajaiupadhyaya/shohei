from __future__ import annotations

from dataclasses import dataclass
import os
from pathlib import Path

import numpy as np
import pandas as pd

# Keep pybaseball cache inside workspace for portability.
os.environ.setdefault(
    "PYBASEBALL_CACHE",
    str((Path(__file__).resolve().parents[2] / "data" / "raw" / ".pybaseball_cache").resolve()),
)
from pybaseball import statcast_batter, statcast_pitcher


BATTER_EVENTS = {
    "single": 1,
    "double": 2,
    "triple": 3,
    "home_run": 4,
}


@dataclass
class BaseballFetcher:
    batter_id: int
    start_date: str
    end_date: str
    include_pitching: bool = True

    def fetch(self) -> pd.DataFrame:
        batting = self._fetch_batting_games()
        if self.include_pitching:
            pitching = self._fetch_pitching_games()
            if not pitching.empty:
                batting = batting.merge(pitching, on="game_date", how="left")
        batting = batting.sort_values("game_date").reset_index(drop=True)
        return batting

    def _fetch_batting_games(self) -> pd.DataFrame:
        raw = statcast_batter(self.start_date, self.end_date, self.batter_id)
        if raw.empty:
            return pd.DataFrame(columns=["game_date"])

        raw = raw.copy()
        hit_value = raw["events"].map(BATTER_EVENTS).fillna(0)
        raw = raw.assign(
            game_date=pd.to_datetime(raw["game_date"]).dt.tz_localize(None),
            hit_value=hit_value,
            is_hit=(hit_value > 0).astype(int),
            is_hr=(raw["events"] == "home_run").astype(int),
            is_walk=raw["events"].isin(["walk", "intent_walk"]).astype(int),
            is_so=(raw["events"] == "strikeout").astype(int),
            is_hbp=(raw["events"] == "hit_by_pitch").astype(int),
            is_sb=raw["events"].isin(["stolen_base_2b", "stolen_base_3b"]).astype(int),
            is_barrel=((raw["launch_speed"] >= 98) & (raw["launch_angle"].between(26, 30))).astype(int),
            is_hard_hit=(raw["launch_speed"] >= 95).astype(int),
        )

        grouped = raw.groupby("game_date", as_index=False).agg(
            plate_appearances=("pitch_number", "count"),
            at_bats=("at_bat_number", "nunique"),
            hits=("is_hit", "sum"),
            home_runs=("is_hr", "sum"),
            rbi=("post_bat_score", lambda x: max(x.max() - x.min(), 0) if len(x) else 0),
            runs=("post_bat_score", "max"),
            walks=("is_walk", "sum"),
            strikeouts=("is_so", "sum"),
            stolen_bases=("is_sb", "sum"),
            total_bases=("hit_value", "sum"),
            avg_exit_velocity=("launch_speed", "mean"),
            max_exit_velocity=("launch_speed", "max"),
            barrels=("is_barrel", "sum"),
            hard_hit_count=("is_hard_hit", "sum"),
            xwoba=("estimated_woba_using_speedangle", "mean"),
            woba=("woba_value", "mean"),
            launch_angle_avg=("launch_angle", "mean"),
            game_pk=("game_pk", "first"),
            home_team=("home_team", "first"),
            away_team=("away_team", "first"),
        )

        grouped["hard_hit_rate"] = grouped["hard_hit_count"] / grouped["plate_appearances"].replace(0, np.nan)
        grouped["batting_avg_game"] = grouped["hits"] / grouped["at_bats"].replace(0, np.nan)
        grouped["slugging_proxy"] = grouped["total_bases"] / grouped["at_bats"].replace(0, np.nan)
        grouped["on_base_events"] = grouped["hits"] + grouped["walks"]
        grouped["is_home_game"] = (grouped["home_team"] == "LAD").astype(int)

        grouped = grouped.fillna(0)
        return grouped

    def _fetch_pitching_games(self) -> pd.DataFrame:
        try:
            raw = statcast_pitcher(self.start_date, self.end_date, self.batter_id)
        except Exception:
            return pd.DataFrame(columns=["game_date"])

        if raw.empty:
            return pd.DataFrame(columns=["game_date"])

        raw = raw.copy()
        raw = raw.assign(
            game_date=pd.to_datetime(raw["game_date"]).dt.tz_localize(None),
            is_pitch_so=(raw["events"] == "strikeout").astype(int),
            is_pitch_bb=raw["events"].isin(["walk", "intent_walk"]).astype(int),
            is_whiff=raw["description"].isin(["swinging_strike", "swinging_strike_blocked"]).astype(int),
        )

        grouped = raw.groupby("game_date", as_index=False).agg(
            pitching_strikeouts=("is_pitch_so", "sum"),
            pitching_walks=("is_pitch_bb", "sum"),
            pitch_count=("pitch_number", "count"),
            avg_fastball_velocity=("release_speed", "mean"),
            whiffs=("is_whiff", "sum"),
            earned_runs=("post_home_score", lambda x: max(x.max() - x.min(), 0) if len(x) else 0),
            innings_pitched=("inning", "max"),
        )
        grouped["is_pitching_start"] = 1
        return grouped
