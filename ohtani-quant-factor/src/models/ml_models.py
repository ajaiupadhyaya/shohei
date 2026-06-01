from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import Lasso, Ridge
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler


@dataclass
class ModelResult:
    predictions: pd.Series
    model_name: str


def train_predict_ridge(train_x: pd.DataFrame, train_y: pd.Series, test_x: pd.DataFrame) -> ModelResult:
    model = Pipeline([("scaler", StandardScaler()), ("ridge", Ridge(alpha=1.0, random_state=42))])
    model.fit(train_x, train_y)
    pred = pd.Series(model.predict(test_x), index=test_x.index, name="pred")
    return ModelResult(predictions=pred, model_name="ridge")


def train_predict_lasso(train_x: pd.DataFrame, train_y: pd.Series, test_x: pd.DataFrame) -> ModelResult:
    model = Pipeline([("scaler", StandardScaler()), ("lasso", Lasso(alpha=0.001, random_state=42))])
    model.fit(train_x, train_y)
    pred = pd.Series(model.predict(test_x), index=test_x.index, name="pred")
    return ModelResult(predictions=pred, model_name="lasso")


def train_predict_rf(train_x: pd.DataFrame, train_y: pd.Series, test_x: pd.DataFrame) -> ModelResult:
    model = RandomForestRegressor(
        n_estimators=300,
        max_depth=6,
        random_state=42,
        min_samples_leaf=5,
    )
    model.fit(train_x, train_y)
    pred = pd.Series(model.predict(test_x), index=test_x.index, name="pred")
    return ModelResult(predictions=pred, model_name="random_forest")


def choose_features(df: pd.DataFrame) -> list[str]:
    candidates = [
        "ohtani_index_simple",
        "ohtani_index_z",
        "rolling_3_game_index",
        "rolling_5_game_index",
        "rolling_10_game_index",
        "days_since_last_game",
        "prior_1d_return",
        "prior_5d_return",
        "prior_20d_return",
        "rolling_vol_20d",
        "spy_ret_1d",
        "weekday",
        "month",
    ]
    return [c for c in candidates if c in df.columns]


def clean_xy(df: pd.DataFrame, target_col: str = "ret_next_close_to_close") -> tuple[pd.DataFrame, pd.Series]:
    feats = choose_features(df)
    x = df[feats].replace([np.inf, -np.inf], np.nan).fillna(0)
    y = df[target_col].replace([np.inf, -np.inf], np.nan).fillna(0)
    return x, y
