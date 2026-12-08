export type AppMode = 'home' | 'realtime' | 'forecast' | 'sector' | 'rescue' | 'backtest' | 'watchlist';

export interface WatchlistItem {
  stockId: string;
  name: string;
  symbol: string;
  sector?: string;
  addedAt: string;
  costPrice?: number;   // 買進持有成本價 (可選)
  shares?: number;      // 持有張數 (可選，1張=1000股)
  targetPrice?: number; // 目標出場價 (可選)
  notes?: string;       // 筆記備忘 (可選)
}

export interface HoldingDiagnosticReport {
  stockId: string;
  stockName: string;
  symbol: string;
  sector: string;
  currentPrice: number;
  prevClose: number;
  priceDiff: number;
  percentDiff: number;
  volume: number;
  
  // User Holding Status
  costPrice?: number;
  shares?: number;
  totalCost?: number;
  marketValue?: number;
  unrealizedPnL?: number;
  unrealizedPnLPct?: number;

  // AI Health & Action Verdict
  healthScore: number; // 0 to 100
  verdict: 'STRONG_HOLD' | 'PROFIT_TAKE' | 'STOP_LOSS' | 'BUY_MORE' | 'NEUTRAL_WAIT';
  verdictLabel: string;
  verdictColor: string;
  verdictSummary: string;

  // Action Playbook & Tactical Thresholds
  defensePoint: number;
  defenseRationale: string;
  firstTarget: number;
  secondTarget: number;
  riskRewardRatio: string;

  // Multi-Factor Breakdown
  technicalTrend: {
    status: 'bullish' | 'bearish' | 'neutral';
    title: string;
    description: string;
    ma5Status: string;
    ma20Status: string;
    ma60Status: string;
  };
  chipVolume: {
    status: 'bullish' | 'bearish' | 'neutral';
    title: string;
    description: string;
  };
  momentumKD: {
    status: 'bullish' | 'bearish' | 'neutral';
    title: string;
    description: string;
    kVal: number;
    dVal: number;
  };
  valuation: {
    peRatio: number | null;
    pbRatio?: number | null;
    dividendYield?: number | null;
    eps?: number | null;
    financialPeriod?: string;
    revenueYoY?: number | null;
    peLevel: string;
    evaluationText: string;
    source?: string;
    isLive?: boolean;
  };

  // Action Scenarios
  scenarios: {
    breakout: string;
    pullback: string;
    warning: string;
  };

  // Quantitative Factor Score Breakdown (五大維度量化評分剖析)
  scoreBreakdown: {
    trendScore: number;         // 均線趨勢分 (滿分 30)
    momentumScore: number;      // 技術動能分 KD+RSI (滿分 25)
    volumeScore: number;        // 量價籌碼力道分 (滿分 20)
    bandScore: number;          // 通道位階分 (滿分 15)
    holdingBufferScore: number; // 成本保護/位階分 (滿分 10)
    totalScore: number;         // 總分 (0 ~ 100)
  };

  generatedAt: string;
}

export interface StockFundamentals {
  peRatio: number | null;
  pbRatio: number | null;
  dividendYield: number | null;
  peDate?: string;
  eps: number | null;
  financialPeriod?: string;
  revenue?: number | null;
  operatingIncome?: number | null;
  netIncome?: number | null;
  monthlyRevenue?: number | null;
  monthlyRevenuePeriod?: string;
  revenueMoM?: number | null;
  revenueYoY?: number | null;
  cumRevenueYoY?: number | null;
  market?: 'TWSE' | 'TPEX';
  source: string;
  isLive: boolean;
}

export interface StockNewsItem {
  title: string;
  link: string;
  source: string;
  pubDate: string;
  sentiment: 'bullish' | 'bearish' | 'neutral';
}

export interface StockNewsAnalysis {
  articles: StockNewsItem[];
  sentimentScore: number;
  normalizedScore: number;
  signal: 'bullish' | 'bearish' | 'neutral';
  bullishCount: number;
  bearishCount: number;
  neutralCount: number;
  summary: string;
  source: string;
  isLive: boolean;
}

export interface StockQuote {
  symbol: string;
  stockId: string;
  name: string;
  currentPrice: number;
  prevClose: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  priceDiff: number;
  percentDiff: number;
  updateTime: string;
  sector?: string;
  isRealtime?: boolean;
  source?: string;
  fundamentals?: StockFundamentals | null;
  news?: StockNewsAnalysis | null;
}

export interface StockHistoryPoint {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  ma5?: number;
  ma20?: number;
  ma60?: number;
  bbUpper?: number;
  bbLower?: number;
  k?: number;
  d?: number;
  rsi?: number;
}

export type DayTradingSuitability = 'SUITABLE' | 'CAUTION' | 'UNSUITABLE';

export interface DayTradingAdvice {
  tick: number;
  suitability: DayTradingSuitability;
  suitabilityScore: number; // 0 to 100
  suitabilityLabel: string;
  suitabilitySummary: string;
  suitabilityReasons: string[];

  // Actionable Price Ladder
  buyPoint: number;             // 建議買進價格
  buyRationale: string;         // 買進評估依據
  sellTarget: number;           // 建議賣出目標價
  sellRationale: string;        // 賣出目標依據
  stopLossPoint: number;        // 建議防守停損價
  stopLossRationale: string;    // 停損設定依據

  // Returns and Risk/Reward
  expectedReturn: number;       // 毛獲利率 % (相容舊屬性)
  expectedGrossReturn: number;  // 毛獲利率 %
  frictionCostPct: number;      // 摩擦成本 % (台股當沖證交稅 0.15% + 手續費 0.10%)
  netExpectedReturn: number;    // 扣除稅費後淨獲利率 %
  riskRewardRatio: number;      // 賺賠比 (如 2.2 : 1)

  // Technical & Market Depth Diagnostics
  vwap: number;                 // 盤中預估均價線 (VWAP)
  intradaySpreadPct: number;    // 盤中震幅空間 %
  instantVolFactor: number;     // 成交量放大倍數 (對比均量)
  stabilityIndex: number;       // 波動穩定度係數
  confidenceShield: number;     // 信心防護乘數

  // Strategy Setup
  strategyType: 'BULL_PULLBACK' | 'BREAKOUT' | 'RANGE_SCALP' | 'AVOID';
  strategyName: string;
  riskNotice: string;

  // Opening Gap & Strategy Analysis
  detectedOpenRelation: 'GAP_UP' | 'FLAT' | 'GAP_DOWN'; // 系統偵測開盤關係 (開高 / 平盤 / 開低)
  appliedOpenRelation: 'GAP_UP' | 'FLAT' | 'GAP_DOWN';  // 當前套用之開盤策略 (支援即時自動或情境切換)
  openGapPct: number;           // 今日開盤漲跌幅 % (相對於昨收)
  gapPattern: 'GAP_UP_STRONG' | 'GAP_UP_FADE' | 'GAP_UP_EXTREME' | 'NORMAL' | 'GAP_DOWN';
  gapPatternDesc: string;       // 開高走高 / 開高走低 / 正常開盤 等狀態說明

  // Indicator-driven Strategy Adjustment
  indicatorCompositeScore: number;    // 所選指標綜合評分 (-1.0 ~ 1.0)
  activeIndicatorsCount: number;      // 啟用指標數量 (0 ~ 10)
  indicatorAdjustmentSummary: string; // 根據開盤狀態及所選指標自動調整區間之說明
}

export type OpenStrategyMode = 'AUTO' | 'GAP_UP' | 'FLAT' | 'GAP_DOWN';

export interface SwingForecast {
  predDirection: string;
  directionColor: string;
  centerPrice: number;
  finalNextLow: number;
  finalNextHigh: number;
  finalTargetMin: number;
  finalTargetMax: number;
  trendStatus: string;
  waveLow: number;
  waveHigh: number;
  waveLowDate: string;
  waveHighDate: string;
  chipFlow: number;
}

export interface PredictionRecord {
  prediction_date: string;
  stock_id: string;
  stock_name: string;
  base_price: number;
  pred_direction: string;
  pred_next_low: number;
  pred_next_high: number;
  actual_direction?: string | null;
  actual_next_low?: number | null;
  actual_next_high?: number | null;
  actual_next_open?: number | null;
  actual_next_close?: number | null;
  actual_date?: string | null;
  ai_score?: number | null;
  is_hit: 'Hit (成功)' | 'Miss (未命中)' | 'Pending';
  strategy_tag?: string;
  selected_indicators?: string[];
}

export interface PredictionPerformancePoint {
  id: string;
  date: string;
  targetDate: string;
  stockId: string;
  stockName: string;
  basePrice: number;
  actualOpen: number;
  actualClose: number;
  actualHigh: number;
  actualLow: number;
  openChangePct: number;
  closeChangePct: number;
  aiScore: number;
  predDirection: string;
  predNextLow: number;
  predNextHigh: number;
  actualDirection: string;
  isHit: 'Hit (成功)' | 'Miss (未命中)' | 'Pending';
}

export interface CorrelationAnalysisSummary {
  sampleSize: number;
  pearsonR: number;            // 皮爾森相關係數 (-1.0 ~ +1.0)
  rSquared: number;            // 判定係數 R^2
  correlationLabel: string;    // '強烈正相關' | '中度正相關' | '弱正相關' | '無明顯相關' | '負相關'
  hitRate: number;             // 方向勝率 %
  avgReturnWhenBullish: number;// 看漲時實際平均收盤漲跌 %
  avgReturnWhenBearish: number;// 看跌時實際平均收盤漲跌 %
  avgScore: number;
  bullishPredictionsCount: number;
  bearishPredictionsCount: number;
  neutralPredictionsCount: number;
}

export interface DynamicBacktestDayResult {
  date: string;
  nextDate: string;
  basePrice: number;
  predDirection: string;
  directionColor: string;
  predSupport: number;
  predResistance: number;
  compositeScore: number;
  volatilityFactor: number;
  actualLow: number;
  actualHigh: number;
  actualClose: number;
  actualDirection: string;
  directionMatch: boolean;
  rangeHit: boolean;
  isHit: 'Hit (成功)' | 'Miss (未命中)';
  simulatedReturnPct: number;
  activeIndicatorsCount: number;
  rationaleSnippet: string;
}

export interface DynamicBacktestSummary {
  stockId: string;
  stockName: string;
  lookbackDays: number;
  testedBarsCount: number;
  winRate: number;
  hitCount: number;
  missCount: number;
  directionAccuracy: number;
  rangeAccuracy: number;
  simulatedTotalReturn: number;
  benchmarkReturn: number;
  alphaReturn: number;
  strategyRating: '卓越 (A+)' | '優良 (A)' | '穩健 (B)' | '待優化 (C)' | '需調整 (D)';
  selectedIndicatorsSummary: string[];
  topDrivers: string[];
}

export interface SectorStockItem {
  stockId: string;
  symbol: string;
  name: string;
  sectorId: string;
  sectorName: string;
  price: number;
  changePct: number;
  role: 'leader' | 'catchup' | 'normal';
  roleTag: string;
  catchUpPotentialPct?: number; // 預估補漲空間 %
  targetPrice?: number;         // 預估補漲目標價
  supportPrice?: number;        // 防守支撐價
  rationale: string;            // 補漲分析與理由
}

export interface SectorFlowItem {
  id: string;
  name: string;
  category?: string;
  changePct: number;
  moneyInflowRatio: number;
  tickers: string[];
  leaders?: SectorStockItem[];
  catchUpStocks?: SectorStockItem[];
}

export type IndicatorCategory = 'fundamental' | 'macro' | 'sentiment' | 'technical';

export type StandardIndicatorKey =
  | 'fundamental' // 基本面
  | 'eps'         // EPS
  | 'news'        // 新聞
  | 'intl_leader' // 國際龍頭
  | 'oil'         // 油價
  | 'treasury'    // 美債
  | 'vix'         // 恐慌指數
  | 'ma'          // 均線
  | 'bollinger'   // 布林通道
  | 'kd';         // KD指標

export interface PresetPack {
  id: string;
  name: string;
  badge: string;
  description: string;
  selectedIndicators: StandardIndicatorKey[];
  weights: Record<StandardIndicatorKey, number>;
}

export interface CustomIndicatorConfig {
  id: StandardIndicatorKey;
  name: string;
  category: IndicatorCategory;
  categoryName: string;
  description: string;
  enabled: boolean;
  weight: number; // 0 to 100
  currentValueDisplay: string;
  signal: 'bullish' | 'bearish' | 'neutral';
  score: number; // -1.0 to 1.0
  volatilityImpact: number; // 0.6 to 2.0
  impactSummary: string;
}

export interface WeightedForecastResult {
  predDirection: string;
  directionColor: string;
  centerPrice: number;
  dynamicSupport: number;
  dynamicResistance: number;
  targetMin: number;
  targetMax: number;
  compositeScore: number;
  volatilityFactor: number;
  trendStatus: string;
  activeWeightsTotal: number;
  indicatorBreakdown: Array<{
    id: StandardIndicatorKey;
    name: string;
    category: IndicatorCategory;
    weight: number;
    effectiveWeight: number;
    score: number;
    signal: 'bullish' | 'bearish' | 'neutral';
    valueDisplay: string;
    impactText: string;
  }>;
  aiAttributionRationale: string[];
}

export interface PredictApiRequest {
  stockId: string;
  stockName: string;
  currentPrice: number;
  selectedIndicators: StandardIndicatorKey[];
  indicatorWeights: Record<StandardIndicatorKey, number>;
  history?: StockHistoryPoint[];
  fundamentals?: StockFundamentals | null;
  news?: StockNewsAnalysis | null;
}

export interface PredictApiResponse {
  ok: boolean;
  source: string;
  prediction: WeightedForecastResult;
  selectedIndicators: StandardIndicatorKey[];
  timestamp: string;
}
