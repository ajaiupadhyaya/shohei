# Coding Agent Handoff: Shohei Ohtani Performance Quant Trading Research Dashboard

## 0. Project Mission
Build a polished research project that tests whether **Shohei Ohtani's MLB performance contains tradable signal for financial markets**. The final product should look like a serious quant-finance case study: clean data pipeline, reproducible backtests, statistical validation, and a beautiful interactive dashboard.

This is **not** meant to claim Ohtani actually moves markets. It is a creative alternative-data quant project that asks:

> Can public sports-performance data be transformed into a trading signal, backtested honestly, and visualized professionally?

The project should be impressive even if the final result is “no alpha.” The quality comes from the research design, data engineering, model discipline, backtest rigor, and visuals.

---

## 1. Core Research Idea
Use Shohei Ohtani's game-by-game performance as an alternative-data signal. Convert his daily MLB performance into numerical features, align those features with market data, and test whether the features predict next-day or short-horizon returns for selected assets.

### Suggested project title
**The Ohtani Factor: Alternative Data, Sports Sentiment, and Quant Trading Signals**

### Primary hypothesis
Strong Ohtani performances may proxy for attention, media buzz, Japanese/U.S. sports sentiment, or consumer-brand enthusiasm, and could have weak short-term relationships with selected market assets.

### Assets to test
Start with a broad basket, then narrow based on narrative and liquidity:

1. **SPY** — U.S. market benchmark.
2. **QQQ** — growth/tech benchmark.
3. **EWJ** — Japan equity ETF.
4. **NKE** — sportswear/global athlete-brand exposure.
5. **DIS** — media/sports ecosystem proxy.
6. **SONY** — Japanese entertainment/media proxy.
7. **DKNG** — sports-betting/sports-attention proxy.
8. **FanDuel parent proxy if available** — likely FLUT, depending data availability.
9. **LAD-related proxy is not directly tradable** — Dodgers are privately owned, so do not pretend otherwise.

Keep the project honest: these are proxies, not direct causal exposures.

---

## 2. Data Sources
Use public/reproducible data.

### Baseball data
Preferred stack:

- `pybaseball` for Baseball Savant, FanGraphs, Baseball Reference style data access.
- Baseball Savant Statcast CSV exports for pitch-level / batted-ball-level detail.
- MLB.com player page or Baseball-Reference game logs for sanity checks.

Useful identifiers:

- Shohei Ohtani MLBAM ID: `660271`.
- Baseball Savant / MLB data should support player-level filtering.

Expected baseball fields:

- `game_date`
- `home_team`, `away_team`
- `opponent`
- `batting_order` if available
- `plate_appearances`
- `at_bats`
- `hits`
- `home_runs`
- `rbi`
- `runs`
- `walks`
- `strikeouts`
- `stolen_bases`
- `total_bases`
- `wpa` if available
- `re24` if available
- `exit_velocity_avg`
- `max_exit_velocity`
- `barrels`
- `hard_hit_rate`
- `xwoba`
- `woba`
- pitching features for seasons when Ohtani pitched:
  - innings pitched
  - earned runs
  - strikeouts
  - walks
  - pitches
  - fastball velocity
  - whiffs
  - pitching game score if available

### Financial data
Preferred options:

- `yfinance` for free historical OHLCV.
- Optional upgrade: Polygon.io, Tiingo, Alpaca, Nasdaq Data Link, or Stooq if user has keys.

Required financial fields:

- `date`
- `open`
- `high`
- `low`
- `close`
- `adj_close`
- `volume`
- calculated returns:
  - `ret_1d_close_to_close`
  - `ret_open_to_close`
  - `ret_next_open_to_close`
  - `ret_next_close_to_close`

### Calendar alignment
This is critical.

Ohtani games are often at night. U.S. markets are closed by the time many games finish. Therefore:

- For night games, signal should usually trade at the **next market open**.
- For day games ending before market close, still default to next open for simplicity and to avoid lookahead bias.
- If game occurs on Friday/Saturday/Sunday, trade on the next market session.
- If multiple games happen before one market session, aggregate features.
- Handle doubleheaders.
- Handle off-days with zero/neutral values or forward-looking rolling forms, but never leak future games.

---

## 3. Project Deliverables
The coding agent should create a complete repository with:

```text
ohtani-quant-factor/
├── README.md
├── pyproject.toml
├── .env.example
├── data/
│   ├── raw/
│   ├── interim/
│   └── processed/
├── notebooks/
│   ├── 01_data_audit.ipynb
│   ├── 02_feature_engineering.ipynb
│   ├── 03_signal_research.ipynb
│   └── 04_backtest_analysis.ipynb
├── src/
│   ├── config.py
│   ├── data/
│   │   ├── fetch_baseball.py
│   │   ├── fetch_market.py
│   │   ├── calendar_align.py
│   │   └── validate.py
│   ├── features/
│   │   ├── ohtani_features.py
│   │   ├── market_features.py
│   │   └── feature_store.py
│   ├── models/
│   │   ├── baselines.py
│   │   ├── ml_models.py
│   │   └── evaluation.py
│   ├── backtest/
│   │   ├── engine.py
│   │   ├── costs.py
│   │   ├── metrics.py
│   │   └── walk_forward.py
│   └── dashboard/
│       ├── app.py
│       ├── components.py
│       ├── charts.py
│       └── theme.py
├── tests/
│   ├── test_calendar_align.py
│   ├── test_no_lookahead.py
│   ├── test_features.py
│   └── test_backtest.py
├── reports/
│   ├── figures/
│   └── final_report.md
└── scripts/
    ├── run_pipeline.py
    ├── run_backtest.py
    └── launch_dashboard.py
```

---

## 4. Tech Stack
Use Python-first tooling.

### Core
- Python 3.11+
- `uv` for environment management
- `pandas`
- `numpy`
- `scipy`
- `scikit-learn`
- `statsmodels`
- `yfinance`
- `pybaseball`
- `pandas-market-calendars`
- `plotly`
- `streamlit` or `dash`
- `pyarrow`
- `pydantic`
- `pytest`

### Optional but impressive
- `xgboost` or `lightgbm`
- `shap`
- `polars`
- `duckdb`
- `altair`
- `great_expectations` or lightweight custom validation

### Recommended dashboard framework
Use **Streamlit** for speed and polish, unless the agent is comfortable building a custom React/Next.js frontend.

If using Streamlit, make it feel premium:
- custom CSS
- dark-mode quant terminal aesthetic
- Plotly charts
- narrative cards
- KPI tiles
- tabs
- clean typography
- no default messy Streamlit look

---

## 5. Feature Engineering
Create a daily Ohtani feature table indexed by market signal date.

### Raw game features
For each Ohtani game:

- `hits`
- `home_runs`
- `rbi`
- `runs`
- `walks`
- `strikeouts`
- `stolen_bases`
- `total_bases`
- `batting_avg_game = hits / at_bats`
- `on_base_events = hits + walks + hbp`
- `slugging_proxy = total_bases / at_bats`
- `is_home_game`
- `is_national_tv_proxy` if available or omit
- `team_win`
- `margin_of_victory`

### Statcast features
If available:

- `avg_exit_velocity`
- `max_exit_velocity`
- `hard_hit_count`
- `barrel_count`
- `xwoba`
- `launch_angle_avg`
- `sweet_spot_count`

### Pitching features
Only for seasons where pitching data exists:

- `innings_pitched`
- `earned_runs`
- `pitching_strikeouts`
- `pitching_walks`
- `pitch_count`
- `pitching_game_score`
- `is_pitching_start`

### Composite Ohtani Performance Index
Create several versions.

#### Simple batting index
```text
ohtani_index_simple =
  2.0 * home_runs
+ 1.2 * hits
+ 0.8 * rbi
+ 0.8 * runs
+ 0.7 * walks
+ 0.7 * stolen_bases
- 0.5 * strikeouts
```

#### Standardized rolling index
Within each season, z-score the daily performance features and combine them:

```text
ohtani_index_z = weighted_sum(zscored_features)
```

Use expanding or rolling z-scores that only use past data to avoid leakage.

#### Attention shock feature
```text
attention_shock = 1 if home_runs >= 2 or total_bases >= 8 or pitching_strikeouts >= 10 else 0
```

#### Bad game shock
```text
bad_game_shock = 1 if strikeouts >= 3 and hits == 0 else 0
```

### Rolling form features
Use only historical data available before the trading decision:

- `rolling_3_game_index`
- `rolling_5_game_index`
- `rolling_10_game_index`
- `rolling_3_game_hr`
- `rolling_5_game_total_bases`
- `rolling_10_game_ops_proxy`
- `days_since_last_game`
- `games_in_last_7_days`

### Market control features
For each asset:

- prior 1-day return
- prior 5-day return
- prior 20-day return
- rolling volatility
- SPY return as market control
- VIX return if available
- day of week
- month
- earnings-day flag if easy; optional

---

## 6. Modeling Plan
Implement this in escalating layers. Do not jump straight to complex ML.

### Layer 1: Exploratory analysis
Answer:

- What happens to next-day returns after Ohtani home runs?
- What happens after multi-hit games?
- What happens after very bad games?
- Are effects different for EWJ, SONY, NKE, DKNG, SPY, QQQ?
- Are results stable by season?
- Are results just random noise?

Visuals:

- event-study plots
- average next-day return by Ohtani performance bucket
- distribution plots
- rolling correlation
- heatmaps by feature and asset

### Layer 2: Linear/statistical models
For each asset:

```text
next_return ~ ohtani_index + market_controls + weekday + lagged_returns
```

Use:

- OLS with robust standard errors
- logistic regression for direction prediction
- permutation tests
- bootstrap confidence intervals

Track:

- coefficient sign
- p-values, but do not over-trust them
- out-of-sample hit rate
- information coefficient
- feature stability

### Layer 3: Machine learning models
Models:

- Ridge regression
- Lasso regression
- Random Forest
- Gradient Boosting
- XGBoost/LightGBM if installed

Targets:

- next-day return regression
- next-day direction classification
- top/bottom quantile classification

Validation:

- time-series split only
- walk-forward validation
- no random train/test split
- no future season leakage

### Layer 4: Trading signal
Convert predictions into positions:

```text
if predicted_return > threshold:
    long asset
elif predicted_return < -threshold:
    short asset or flat
else:
    flat
```

Start long-only to keep it simple and realistic:

```text
position = 1 if signal_score > threshold else 0
```

Test thresholds:

- top 10% Ohtani index days
- top 20% Ohtani index days
- prediction > 0
- prediction > transaction_cost + buffer

---

## 7. Backtesting Requirements
Backtest must be honest and explicit.

### Rules
- No lookahead bias.
- Signals generated after Ohtani game data is known.
- Trades execute at next market open or next close, depending configured strategy.
- Include transaction costs.
- Include slippage.
- Compare against buy-and-hold.
- Compare against random signal baseline.
- Compare against simple momentum baseline.

### Costs
Default:

```text
commission = 0
slippage_bps = 5
transaction_cost_bps = 2
```

### Metrics
Calculate:

- cumulative return
- annualized return
- annualized volatility
- Sharpe ratio
- Sortino ratio
- max drawdown
- Calmar ratio
- win rate
- average win
- average loss
- profit factor
- exposure percentage
- turnover
- number of trades
- alpha/beta vs SPY
- information ratio

### Robustness checks
- Season-by-season results
- Asset-by-asset results
- Train on Angels years, test on Dodgers years
- Exclude 2020 shortened season or treat separately
- Remove extreme market days
- Compare to random shuffled Ohtani index
- Multiple-hypothesis warning

---

## 8. Dashboard Requirements
Create a beautiful dashboard that tells a story.

### Dashboard pages/tabs

#### 1. Overview
Hero section:

- title: **The Ohtani Factor**
- subtitle: **Testing whether baseball greatness contains tradable market signal**
- date range
- asset universe
- model selected
- signal status

KPI cards:

- best-performing strategy
- Sharpe ratio
- max drawdown
- total return
- benchmark return
- number of trades
- hit rate
- strongest Ohtani feature

#### 2. Ohtani Performance Engine
Charts:

- Ohtani Performance Index over time
- home runs / total bases timeline
- rolling 5-game form
- best games table
- game-level Statcast distribution
- calendar heatmap of performance shocks

#### 3. Signal Research
Charts:

- feature correlation heatmap
- next-day return by performance bucket
- event study after HR games
- rolling information coefficient
- scatter of Ohtani index vs next-day return
- coefficient plot from linear model

#### 4. Backtest Lab
Interactive controls:

- asset selector
- strategy selector
- threshold selector
- date range selector
- transaction cost selector
- long-only vs long/short toggle

Charts:

- equity curve vs benchmark
- drawdown chart
- monthly returns heatmap
- trade markers on price chart
- rolling Sharpe
- return distribution

#### 5. Model Explainability
Charts:

- feature importance
- SHAP summary if available
- prediction calibration
- confusion matrix for direction model
- actual vs predicted returns

#### 6. Final Findings
Narrative section:

- What worked
- What did not work
- Whether alpha survived out-of-sample
- Limitations
- Next research extensions

---

## 9. Visual Design Direction
The dashboard should feel like a blend of:

- Bloomberg terminal
- sports analytics war room
- modern quant fund research report
- premium editorial story

### Design language
- dark background
- clean white/gray text
- one accent color inspired by Dodgers blue
- subtle red accent for negative returns
- card-based layout
- lots of spacing
- professional typography
- no clutter
- every chart should have a clear title and takeaway caption

### Visual motifs
Use small tasteful details:

- baseball diamond mini-icons
- trading candlestick motif
- “signal strength” gauge
- game-day markers on return charts
- Ohtani event annotations: HR, multi-HR, pitching gem, bad game

Do not make it cartoonish.

---

## 10. README Requirements
The README must include:

1. Project title and screenshot.
2. One-paragraph summary.
3. Research question.
4. Data sources.
5. Methodology.
6. How to install.
7. How to run pipeline.
8. How to launch dashboard.
9. Backtesting assumptions.
10. Key findings.
11. Limitations.
12. Future work.
13. Disclaimer: educational research, not financial advice.

Example README opening:

```md
# The Ohtani Factor

A quant research dashboard testing whether Shohei Ohtani's game-by-game performance contains predictive signal for selected market assets. The project combines MLB Statcast data, financial time series, feature engineering, walk-forward modeling, and backtesting to evaluate a playful but rigorous alternative-data hypothesis.
```

---

## 11. Implementation Steps for the Coding Agent

### Phase 1: Repo setup
- Create the folder structure.
- Add `pyproject.toml`.
- Add `.env.example`.
- Add logging.
- Add config file with date ranges, assets, and paths.

### Phase 2: Data collection
- Fetch Ohtani game logs from 2018 onward.
- Fetch Statcast data where available.
- Fetch market data for selected tickers.
- Save raw data to `data/raw`.
- Cache all data to avoid repeated API/scrape calls.

### Phase 3: Data validation
- Check missing dates.
- Check duplicate games.
- Check doubleheaders.
- Check market holidays.
- Check asset data availability.
- Create a validation report.

### Phase 4: Calendar alignment
- Build `signal_date` from `game_date`.
- Map each Ohtani game to the next tradable market session.
- Aggregate multiple games per signal date.
- Save aligned dataset.

### Phase 5: Features
- Create Ohtani raw features.
- Create composite indexes.
- Create rolling form features.
- Create market controls.
- Save final modeling table.

### Phase 6: Research notebooks
- Data audit notebook.
- Feature analysis notebook.
- Signal research notebook.
- Backtest notebook.

### Phase 7: Models
- Implement baseline event strategies.
- Implement regression/classification models.
- Implement walk-forward splits.
- Save predictions.

### Phase 8: Backtest engine
- Convert signals to positions.
- Apply costs.
- Generate trade logs.
- Calculate metrics.
- Save results.

### Phase 9: Dashboard
- Build Streamlit app.
- Add interactive controls.
- Add all required pages.
- Make visual design premium.
- Add narrative findings.

### Phase 10: Final polish
- Add tests.
- Add screenshots.
- Add final report.
- Make `README.md` excellent.
- Ensure one-command reproducibility.

---

## 12. Commands the Finished Repo Should Support

```bash
# install
uv sync

# fetch and process data
uv run python scripts/run_pipeline.py

# run backtests
uv run python scripts/run_backtest.py

# launch dashboard
uv run streamlit run src/dashboard/app.py

# run tests
uv run pytest
```

---

## 13. Minimum Viable Version
If time is limited, build this first:

1. Fetch Ohtani game logs.
2. Fetch SPY, QQQ, EWJ, SONY, NKE, DKNG data.
3. Create `ohtani_index_simple`.
4. Align each game to next trading day.
5. Test event strategy: long asset after top-quartile Ohtani games.
6. Backtest vs buy-and-hold.
7. Dashboard with Overview, Ohtani Index, Signal Research, Backtest.

This MVP is enough to show the concept.

---

## 14. Stretch Goals

### News/sentiment layer
Add media attention features:

- Google Trends for “Shohei Ohtani”
- GDELT news volume
- Reddit/social mentions if accessible
- YouTube/search trend proxies

Features:

- `news_volume_spike`
- `google_trend_score`
- `media_attention_rolling_z`

### Intraday version
If intraday market data is available:

- Test next-open to next-close returns.
- Test overnight returns.
- Test after late-night games vs next-day open.

### Betting-market comparison
Compare Ohtani performance signal to sports betting lines or fantasy projections, if accessible.

### Portfolio optimizer
Create a multi-asset strategy that allocates across assets based on predicted return/risk.

### LLM report generator
Generate an automated “daily Ohtani market brief”:

```text
Ohtani went 3-for-5 with 2 HR and 6 total bases last night. Historically, similar games produced above-average next-session returns in EWJ and SONY, though confidence remains low due to sample size.
```

---

## 15. Important Research Warnings
The agent must include these warnings in the README/report:

- This is educational research, not investment advice.
- Sports performance is unlikely to be a stable causal driver of asset returns.
- Any observed signal may be noise, data mining, or multiple-testing bias.
- Small sample size is a serious limitation.
- Backtests must not be overfit.
- Real-world execution would require latency, liquidity, borrow availability, and risk controls.
- The point is to demonstrate alternative-data research methodology.

---

## 16. Final Output Quality Bar
The finished project should be strong enough to include in a CS / quant finance portfolio.

It should demonstrate:

- data engineering
- time-series alignment
- feature engineering
- statistics
- ML modeling
- backtesting
- visualization
- product/dashboard design
- honest research communication

The final dashboard should make someone say:

> “This is a weird idea, but the execution is genuinely impressive.”

---

## 17. Agent Instruction Summary
Build the repository end-to-end. Prioritize correctness and presentation. Do not overclaim alpha. Make the analysis rigorous, reproducible, and beautiful. Include clean code, tests, a polished dashboard, and a professional README/report.
