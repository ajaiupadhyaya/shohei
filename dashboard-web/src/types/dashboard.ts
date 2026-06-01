export type Manifest = {
  generated_at_utc: string;
  schema_version: string;
  input_paths: Record<string, string | null>;
  input_file_mtime_utc: Record<string, string>;
  row_counts: Record<string, number>;
  assets: string[];
  date_window: {
    start: string;
    end: string;
  };
};

export type Overview = {
  headline: {
    best_asset_by_sharpe: string;
    best_sharpe: number;
    worst_asset_by_sharpe: string;
    worst_sharpe: number;
    avg_sharpe: number;
    avg_cumulative_return_pct: number;
  };
  leaderboard: Array<{
    asset: string;
    sharpe: number;
    cumulative_return_pct: number;
    max_drawdown_pct: number;
    sortino: number;
    turnover: number;
    num_trades: number;
  }>;
  excess_equity_ranking: Array<{
    asset: string;
    strategy_terminal_equity: number;
    benchmark_terminal_equity: number;
    excess_equity: number;
  }>;
};

export type AssetPoint = {
  signal_date: string;
  home_runs: number;
  hits: number;
  total_bases: number;
  ohtani_index_simple: number;
  ohtani_index_z: number;
  attention_shock: number;
  bad_game_shock: number;
  position: number;
  ret_next_close_to_close: number;
  strategy_return: number;
  equity_curve: number;
  benchmark_curve: number;
};

export type AssetTimeseries = Record<
  string,
  {
    date_range: { start: string; end: string };
    rows: number;
    points: AssetPoint[];
  }
>;

export type Correlations = {
  columns: string[];
  matrix: Array<{
    x: string;
    y: string;
    value: number;
  }>;
};

export type EventStudy = {
  attention_shock: Array<{
    horizon_days: number;
    avg_return_pct: number;
    median_return_pct: number;
    observations: number;
  }>;
  bad_game_shock: Array<{
    horizon_days: number;
    avg_return_pct: number;
    median_return_pct: number;
    observations: number;
  }>;
};

export type ResearchSummary = {
  status: string;
  executive_summary: string;
  key_findings: string[];
  limitations: string[];
  verdict: string;
};
