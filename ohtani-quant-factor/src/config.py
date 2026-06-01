from __future__ import annotations

import os
from pathlib import Path

from pydantic import BaseModel, Field


class Settings(BaseModel):
    start_date: str = Field(default=os.getenv("START_DATE", "2018-03-01"))
    end_date: str = Field(default=os.getenv("END_DATE", "2026-01-01"))
    assets: list[str] = Field(
        default_factory=lambda: os.getenv(
            "ASSETS", "SPY,QQQ,EWJ,NKE,DIS,SONY,DKNG,FLUT"
        ).split(",")
    )
    ohtani_batter_id: int = Field(default=int(os.getenv("OHTANI_BATTER_ID", "660271")))
    use_pitching_data: bool = Field(
        default=os.getenv("USE_PITCHING_DATA", "true").lower() == "true"
    )
    data_dir: Path = Path("data")
    raw_dir: Path = Path("data/raw")
    interim_dir: Path = Path("data/interim")
    processed_dir: Path = Path("data/processed")
    reports_dir: Path = Path("reports")
    figures_dir: Path = Path("reports/figures")


def get_settings() -> Settings:
    settings = Settings()
    for directory in [
        settings.data_dir,
        settings.raw_dir,
        settings.interim_dir,
        settings.processed_dir,
        settings.reports_dir,
        settings.figures_dir,
    ]:
        directory.mkdir(parents=True, exist_ok=True)
    return settings
