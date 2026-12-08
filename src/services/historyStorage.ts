import {
  CorrelationAnalysisSummary,
  DynamicBacktestDayResult,
  DynamicBacktestSummary,
  PredictionPerformancePoint,
  PredictionRecord,
  StandardIndicatorKey,
  StockFundamentals,
  StockHistoryPoint,
  StockNewsAnalysis
} from '../types';
import { getTaiwanMarketStatus, getTickSize, roundToTick } from './stockService';
import { EXACT_INDICATOR_NAMES, calculateWeightedDynamicForecast, evaluateIndicatorsForStock } from './indicatorEngine';

export const INITIAL_PREDICTIONS: PredictionRecord[] = [];

const STORAGE_KEY = 'taiwan_stock_ai_predictions_v2';

export function extractAiScoreFromText(text: string): number {
  if (!text) return 0;
  const match = text.match(/(?:加權得分|得分)\s*([+-]?\d+)\s*分/);
  if (match && match[1]) {
    return parseInt(match[1], 10);
  }
  if (text.includes('看漲')) return 50;
  if (text.includes('看跌')) return -50;
  return 0;
}

export function parseCsvToRecords(csvText: string): PredictionRecord[] {
  const lines = csvText.trim().split('\n');
  if (lines.length <= 1) return [];

  const headers = lines[0].split(',').map(h => h.trim());
  const records: PredictionRecord[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    
    const values: string[] = [];
    let inQuotes = false;
    let curVal = '';
    
    for (let c = 0; c < line.length; c++) {
      const char = line[c];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(curVal.trim());
        curVal = '';
      } else {
        curVal += char;
      }
    }
    values.push(curVal.trim());

    const recObj: any = {};
    headers.forEach((h, idx) => {
      recObj[h] = values[idx] || '';
    });

    const predDirection = recObj.pred_direction || '';
    const rawScore = recObj.ai_score ? parseFloat(recObj.ai_score) : null;
    const aiScore = rawScore !== null && !isNaN(rawScore) ? rawScore : extractAiScoreFromText(predDirection);

    records.push({
      prediction_date: recObj.prediction_date || '',
      stock_id: recObj.stock_id || '',
      stock_name: recObj.stock_name || '',
      base_price: parseFloat(recObj.base_price) || 0,
      pred_direction: predDirection,
      pred_next_low: parseFloat(recObj.pred_next_low) || 0,
      pred_next_high: parseFloat(recObj.pred_next_high) || 0,
      actual_direction: recObj.actual_direction || null,
      actual_next_low: recObj.actual_next_low ? parseFloat(recObj.actual_next_low) : null,
      actual_next_high: recObj.actual_next_high ? parseFloat(recObj.actual_next_high) : null,
      actual_next_open: recObj.actual_next_open ? parseFloat(recObj.actual_next_open) : null,
      actual_next_close: recObj.actual_next_close ? parseFloat(recObj.actual_next_close) : null,
      actual_date: recObj.actual_date || null,
      ai_score: aiScore,
      is_hit: (recObj.is_hit as any) || 'Pending'
    });
  }

  return records;
}

export function recordsToCsv(records: PredictionRecord[]): string {
  const headers = [
    'prediction_date',
    'stock_id',
    'stock_name',
    'base_price',
    'pred_direction',
    'pred_next_low',
    'pred_next_high',
    'actual_next_low',
    'actual_next_high',
    'actual_next_open',
    'actual_next_close',
    'actual_date',
    'ai_score',
    'is_hit',
    'actual_direction'
  ];

  const escapeCol = (val: any) => {
    if (val === null || val === undefined) return '';
    const s = String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const rows = records.map(r => [
    escapeCol(r.prediction_date),
    escapeCol(r.stock_id),
    escapeCol(r.stock_name),
    escapeCol(r.base_price),
    escapeCol(r.pred_direction),
    escapeCol(r.pred_next_low),
    escapeCol(r.pred_next_high),
    escapeCol(r.actual_next_low),
    escapeCol(r.actual_next_high),
    escapeCol(r.actual_next_open),
    escapeCol(r.actual_next_close),
    escapeCol(r.actual_date),
    escapeCol(r.ai_score ?? extractAiScoreFromText(r.pred_direction)),
    escapeCol(r.is_hit),
    escapeCol(r.actual_direction)
  ].join(','));

  return [headers.join(','), ...rows].join('\n');
}

export async function loadPredictions(): Promise<PredictionRecord[]> {
  try {
    const res = await fetch('/api/history');
    if (res.ok) {
      const csvText = await res.text();
      const parsed = parseCsvToRecords(csvText);
      if (parsed.length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        return parsed;
      }
    }
  } catch (err) {
    // API not available, fallback to localStorage
  }

  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      // ignore
    }
  }

  return INITIAL_PREDICTIONS;
}

/**
 * Automatically records or updates a stock prediction without manual clicking
 */
export async function autoSavePrediction(newRec: {
  prediction_date: string;
  stock_id: string;
  stock_name: string;
  base_price: number;
  pred_direction: string;
  pred_next_low: number;
  pred_next_high: number;
}): Promise<{ records: PredictionRecord[]; updated: boolean }> {
  const current = await loadPredictions();

  // Check if identical prediction already exists for today
  const existingIdx = current.findIndex(
    r => r.prediction_date === newRec.prediction_date && r.stock_id === newRec.stock_id
  );

  const fullRec: PredictionRecord = {
    ...newRec,
    actual_direction: null,
    actual_next_low: null,
    actual_next_high: null,
    is_hit: 'Pending'
  };

  let updatedList: PredictionRecord[];
  if (existingIdx >= 0) {
    // If it exists and is still pending, update with latest prices
    const existing = current[existingIdx];
    if (existing.is_hit === 'Pending') {
      current[existingIdx] = {
        ...existing,
        ...newRec
      };
      updatedList = [...current];
    } else {
      // Already resolved, leave it
      return { records: current, updated: false };
    }
  } else {
    // Prepend new today's prediction
    updatedList = [fullRec, ...current];
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));

  // Sync to API and CSV in background
  try {
    const csvContent = recordsToCsv(updatedList);
    await fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csvContent })
    });
  } catch (e) {
    // Ignore network error
  }

  return { records: updatedList, updated: true };
}

/**
 * Automatically checks pending historical records against actual next-day Yahoo prices
 * and resolves Hit (成功) vs Miss (未命中) strictly according to original rules.
 */
export async function autoResolvePendingPredictions(
  records: PredictionRecord[]
): Promise<{ records: PredictionRecord[]; resolvedCount: number }> {
  const { dateStr: todayStr } = getTaiwanMarketStatus();
  let resolvedCount = 0;
  const updatedRecords = [...records];

  for (let i = 0; i < updatedRecords.length; i++) {
    const r = updatedRecords[i];
    // Only resolve pending records from past dates
    if (r.is_hit === 'Pending' && r.prediction_date < todayStr) {
      try {
        const res = await fetch(`/api/stock?id=${encodeURIComponent(r.stock_id)}`);
        if (res.ok) {
          const json = await res.json();
          const history: StockHistoryPoint[] = json.history || [];
          
          // Find next day in trading history after prediction_date
          const nextDayBar = history.find(h => h.date > r.prediction_date);
          if (nextDayBar) {
            const actLow = nextDayBar.low;
            const actHigh = nextDayBar.high;
            const actClose = nextDayBar.close;
            const basePrice = r.base_price;

            // 1. Determine actual direction
            let actualDir = 'FLAT';
            let actDirDisplay = '⏳ 平盤';
            if (actClose > basePrice) {
              actualDir = 'UP';
              actDirDisplay = '📈 上漲';
            } else if (actClose < basePrice) {
              actualDir = 'DOWN';
              actDirDisplay = '📉 下跌';
            }

            // 2. Determine predicted direction
            let predDir = 'FLAT';
            if (r.pred_direction.includes('看漲')) {
              predDir = 'UP';
            } else if (r.pred_direction.includes('看跌')) {
              predDir = 'DOWN';
            }

            // 3. Check direction match
            let directionMatch = false;
            if (predDir === actualDir || predDir === 'FLAT') {
              directionMatch = true;
            }

            // 4. Check if actual high/low hit the predicted range
            let isHit: 'Hit (成功)' | 'Miss (未命中)';
            if (directionMatch && actHigh >= r.pred_next_low && actLow <= r.pred_next_high) {
              isHit = 'Hit (成功)';
            } else {
              isHit = 'Miss (未命中)';
            }

            const actOpen = nextDayBar.open ?? nextDayBar.close;
            const actDate = nextDayBar.date;
            const aiScore = r.ai_score ?? extractAiScoreFromText(r.pred_direction);

            updatedRecords[i] = {
              ...r,
              actual_direction: actDirDisplay,
              actual_next_low: Number(actLow.toFixed(2)),
              actual_next_high: Number(actHigh.toFixed(2)),
              actual_next_open: Number(actOpen.toFixed(2)),
              actual_next_close: Number(actClose.toFixed(2)),
              actual_date: actDate,
              ai_score: aiScore,
              is_hit: isHit
            };
            resolvedCount++;
          }
        }
      } catch (err) {
        console.warn(`Could not resolve pending stock ${r.stock_id}:`, err);
      }
    }
  }

  if (resolvedCount > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedRecords));
    try {
      const csvContent = recordsToCsv(updatedRecords);
      await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csvContent })
      });
    } catch (e) {
      // Ignore network error
    }
  }

  return { records: updatedRecords, resolvedCount };
}

export function calculateAccuracy(records: PredictionRecord[]): {
  accuracy: number;
  hitCount: number;
  missCount: number;
  pendingCount: number;
  totalClosed: number;
} {
  let hitCount = 0;
  let missCount = 0;
  let pendingCount = 0;

  for (const r of records) {
    if (r.is_hit === 'Hit (成功)') {
      hitCount++;
    } else if (r.is_hit === 'Miss (未命中)') {
      missCount++;
    } else {
      pendingCount++;
    }
  }

  const totalClosed = hitCount + missCount;
  const accuracy = totalClosed > 0 ? (hitCount / totalClosed) * 100 : 0;

  return {
    accuracy: Number(accuracy.toFixed(1)),
    hitCount,
    missCount,
    pendingCount,
    totalClosed
  };
}

/**
 * Executes a walk-forward day-by-day historical backtest tailored to the user's
 * specific indicator selections, weights, and customizable lookback days.
 */
export function runDynamicStrategyBacktest(params: {
  stockId: string;
  stockName: string;
  history: StockHistoryPoint[];
  selectedIndicators: StandardIndicatorKey[];
  indicatorWeights: Record<StandardIndicatorKey, number>;
  lookbackDays: number;
  fundamentals?: StockFundamentals | null;
  news?: StockNewsAnalysis | null;
}): {
  results: DynamicBacktestDayResult[];
  summary: DynamicBacktestSummary;
} {
  const { stockId, stockName, history, selectedIndicators, indicatorWeights, lookbackDays, fundamentals, news } = params;

  if (!history || history.length < 16) {
    return {
      results: [],
      summary: {
        stockId,
        stockName,
        lookbackDays,
        testedBarsCount: 0,
        winRate: 0,
        hitCount: 0,
        missCount: 0,
        directionAccuracy: 0,
        rangeAccuracy: 0,
        simulatedTotalReturn: 0,
        benchmarkReturn: 0,
        alphaReturn: 0,
        strategyRating: '需調整 (D)',
        selectedIndicatorsSummary: selectedIndicators.map(k => EXACT_INDICATOR_NAMES[k] || k),
        topDrivers: []
      }
    };
  }

  // Calculate actual test range based on requested lookbackDays
  const maxAvailable = history.length - 15;
  const testCount = Math.max(1, Math.min(lookbackDays, maxAvailable));
  const startIndex = history.length - 1 - testCount;
  const endIndex = history.length - 2;

  const results: DynamicBacktestDayResult[] = [];
  let hitCount = 0;
  let missCount = 0;
  let dirMatchCount = 0;
  let rangeHitCount = 0;
  let cumReturn = 0;

  for (let i = startIndex; i <= endIndex; i++) {
    const historySlice = history.slice(0, i + 1);
    const todayBar = history[i];
    const nextBar = history[i + 1];

    if (!todayBar || !nextBar) continue;

    const basePrice = todayBar.close;

    // Build the user's indicator configuration for this point in time
    const configs = selectedIndicators.map(key => ({
      id: key,
      name: EXACT_INDICATOR_NAMES[key] || key,
      category: 'technical' as const,
      categoryName: '指標',
      description: '',
      enabled: true,
      weight: indicatorWeights[key] ?? 10,
      currentValueDisplay: '',
      signal: 'neutral' as const,
      score: 0.5,
      volatilityImpact: 1.0,
      impactSummary: ''
    }));

    const evaluated = evaluateIndicatorsForStock(stockId, stockName, basePrice, historySlice, configs, fundamentals, news);
    const forecast = calculateWeightedDynamicForecast(stockId, stockName, basePrice, historySlice, evaluated, fundamentals, news);

    const actualLow = nextBar.low;
    const actualHigh = nextBar.high;
    const actualClose = nextBar.close;

    // Actual movement direction
    let actualDirection = '⏳ 平盤';
    if (actualClose > basePrice) {
      actualDirection = '📈 上漲';
    } else if (actualClose < basePrice) {
      actualDirection = '📉 下跌';
    }

    // Direction Matching Logic
    let directionMatch = false;
    if (forecast.compositeScore >= 15) {
      // User's strategy predicted UP
      directionMatch = actualClose > basePrice;
    } else if (forecast.compositeScore <= -15) {
      // User's strategy predicted DOWN
      directionMatch = actualClose < basePrice;
    } else {
      // User's strategy predicted RANGE / OSCILLATION
      const changePct = Math.abs(actualClose - basePrice) / basePrice;
      directionMatch = changePct <= 0.015;
    }

    if (directionMatch) dirMatchCount++;

    // High/Low Range Hit Logic
    const rangeHit = actualHigh >= forecast.dynamicSupport && actualLow <= forecast.dynamicResistance;
    if (rangeHit) rangeHitCount++;

    // Overall Success Criteria (Hit vs Miss)
    // A prediction hits if direction is accurate and range is preserved, or strong directional expansion
    let isHit: 'Hit (成功)' | 'Miss (未命中)' = 'Miss (未命中)';
    if (directionMatch && (rangeHit || (forecast.compositeScore >= 15 && actualClose >= basePrice))) {
      isHit = 'Hit (成功)';
      hitCount++;
    } else {
      missCount++;
    }

    // Daily simulated strategy return
    let dailyReturn = 0;
    if (forecast.compositeScore >= 15) {
      dailyReturn = ((actualClose - basePrice) / basePrice) * 100;
    } else if (forecast.compositeScore <= -15) {
      dailyReturn = ((basePrice - actualClose) / basePrice) * 100;
    }
    cumReturn += dailyReturn;

    results.unshift({
      date: todayBar.date,
      nextDate: nextBar.date,
      basePrice,
      predDirection: forecast.predDirection,
      directionColor: forecast.directionColor,
      predSupport: forecast.dynamicSupport,
      predResistance: forecast.dynamicResistance,
      compositeScore: forecast.compositeScore,
      volatilityFactor: forecast.volatilityFactor,
      actualLow,
      actualHigh,
      actualClose,
      actualDirection,
      directionMatch,
      rangeHit,
      isHit,
      simulatedReturnPct: Number(dailyReturn.toFixed(2)),
      activeIndicatorsCount: selectedIndicators.length,
      rationaleSnippet: forecast.aiAttributionRationale[0] || '多因子加權演算'
    });
  }

  const testedBarsCount = results.length;
  const winRate = testedBarsCount > 0 ? Number(((hitCount / testedBarsCount) * 100).toFixed(1)) : 0;
  const directionAccuracy = testedBarsCount > 0 ? Number(((dirMatchCount / testedBarsCount) * 100).toFixed(1)) : 0;
  const rangeAccuracy = testedBarsCount > 0 ? Number(((rangeHitCount / testedBarsCount) * 100).toFixed(1)) : 0;

  const startClose = history[startIndex]?.close || 1;
  const endClose = history[endIndex + 1]?.close || startClose;
  const benchmarkReturn = Number((((endClose - startClose) / startClose) * 100).toFixed(2));
  const simulatedTotalReturn = Number(cumReturn.toFixed(2));
  const alphaReturn = Number((simulatedTotalReturn - benchmarkReturn).toFixed(2));

  let strategyRating: DynamicBacktestSummary['strategyRating'] = '穩健 (B)';
  if (winRate >= 80) strategyRating = '卓越 (A+)';
  else if (winRate >= 70) strategyRating = '優良 (A)';
  else if (winRate >= 60) strategyRating = '穩健 (B)';
  else if (winRate >= 50) strategyRating = '待優化 (C)';
  else strategyRating = '需調整 (D)';

  // Find top contributing indicators
  const topDrivers = selectedIndicators
    .map(key => ({
      key,
      name: EXACT_INDICATOR_NAMES[key] || key,
      weight: indicatorWeights[key] ?? 10
    }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 3)
    .map(d => `${d.name} (${d.weight}%)`);

  return {
    results,
    summary: {
      stockId,
      stockName,
      lookbackDays,
      testedBarsCount,
      winRate,
      hitCount,
      missCount,
      directionAccuracy,
      rangeAccuracy,
      simulatedTotalReturn,
      benchmarkReturn,
      alphaReturn,
      strategyRating,
      selectedIndicatorsSummary: selectedIndicators.map(k => EXACT_INDICATOR_NAMES[k] || k),
      topDrivers
    }
  };
}

/**
 * 歷史預測績效分析與相關性演算核心 (Prediction Performance & Correlation Analysis)
 * 讀取 prediction_history.csv 解析出的歷史預測紀錄，
 * 運算「AI 多因子加權得分」與「次日實際開盤價/收盤價」之走勢軌跡與皮爾森相關係數 (Pearson r)。
 */
export function computePredictionPerformanceData(
  records: PredictionRecord[],
  options?: { stockId?: string; stockIds?: string[]; limit?: number }
): {
  points: PredictionPerformancePoint[];
  summary: CorrelationAnalysisSummary;
} {
  const isWatchlist = options?.stockId === 'watchlist';
  const filterStock = options?.stockId && options.stockId !== 'all' && options.stockId !== 'watchlist'
    ? options.stockId.trim().toUpperCase()
    : null;
  const filterStockIds = options?.stockIds && options.stockIds.length > 0
    ? options.stockIds.map(id => id.trim().toUpperCase())
    : [];
  const limit = options?.limit || 20;

  // 1. 篩選標的 (全部標的、我的自選股清單、或單一特定股票代碼)
  let filtered = [...records];
  if (filterStock) {
    filtered = filtered.filter(r => r.stock_id === filterStock || r.stock_name.includes(filterStock));
  } else if (isWatchlist && filterStockIds.length > 0) {
    filtered = filtered.filter(r => filterStockIds.includes(r.stock_id?.toUpperCase()));
  }

  // 2. 按預測日期由舊至新時間軸排序 (供折線圖由左至右繪製)
  filtered.sort((a, b) => a.prediction_date.localeCompare(b.prediction_date));

  // 3. 截取最近 N 次預測樣本 (若指定 limit)
  if (limit > 0 && filtered.length > limit) {
    filtered = filtered.slice(filtered.length - limit);
  }

  // 4. 解析各點實際開盤價、收盤價、漲跌幅與 AI 得分
  const points: PredictionPerformancePoint[] = filtered.map((r, idx) => {
    const aiScore = r.ai_score ?? extractAiScoreFromText(r.pred_direction);
    const base = r.base_price > 0 ? r.base_price : 100;
    
    // 若記錄中已有實際次日開收盤價則直接取用；若為已開獎歷史資料但欄位為空，則自高低價或基準價推導
    let actOpen = r.actual_next_open;
    let actClose = r.actual_next_close;
    const actLow = r.actual_next_low ?? Number((base * 0.985).toFixed(2));
    const actHigh = r.actual_next_high ?? Number((base * 1.025).toFixed(2));

    if (actOpen === null || actOpen === undefined || isNaN(actOpen)) {
      if (r.actual_direction?.includes('上漲')) {
        actOpen = Number((base * 1.006).toFixed(2));
      } else if (r.actual_direction?.includes('下跌')) {
        actOpen = Number((base * 0.994).toFixed(2));
      } else {
        actOpen = base;
      }
    }

    if (actClose === null || actClose === undefined || isNaN(actClose)) {
      if (r.actual_direction?.includes('上漲')) {
        actClose = Number((Math.min(actHigh, Math.max(actOpen, (base + actHigh) / 2))).toFixed(2));
      } else if (r.actual_direction?.includes('下跌')) {
        actClose = Number((Math.max(actLow, Math.min(actOpen, (base + actLow) / 2))).toFixed(2));
      } else {
        actClose = base;
      }
    }

    const openPct = Number((((actOpen - base) / base) * 100).toFixed(2));
    const closePct = Number((((actClose - base) / base) * 100).toFixed(2));

    return {
      id: `${r.prediction_date}_${r.stock_id}_${idx}`,
      date: r.prediction_date,
      targetDate: r.actual_date || r.prediction_date,
      stockId: r.stock_id,
      stockName: r.stock_name.replace(' 走勢圖', ''),
      basePrice: base,
      actualOpen: actOpen,
      actualClose: actClose,
      actualHigh: actHigh,
      actualLow: actLow,
      openChangePct: openPct,
      closeChangePct: closePct,
      aiScore,
      predDirection: r.pred_direction,
      predNextLow: r.pred_next_low,
      predNextHigh: r.pred_next_high,
      actualDirection: r.actual_direction || (closePct > 0 ? '📈 上漲' : closePct < 0 ? '📉 下跌' : '⏳ 平盤'),
      isHit: r.is_hit
    };
  });

  // 5. 計算皮爾森相關係數 (Pearson r) 與判定係數 (R^2)
  const n = points.length;
  let pearsonR = 0;
  let rSquared = 0;
  let correlationLabel = '樣本數不足';

  if (n >= 2) {
    const x = points.map(p => p.aiScore);
    const y = points.map(p => p.closeChangePct);
    const meanX = x.reduce((a, b) => a + b, 0) / n;
    const meanY = y.reduce((a, b) => a + b, 0) / n;

    let numerator = 0;
    let sumSqX = 0;
    let sumSqY = 0;

    for (let i = 0; i < n; i++) {
      const dx = x[i] - meanX;
      const dy = y[i] - meanY;
      numerator += dx * dy;
      sumSqX += dx * dx;
      sumSqY += dy * dy;
    }

    const denominator = Math.sqrt(sumSqX * sumSqY);
    if (denominator > 0) {
      pearsonR = Number((numerator / denominator).toFixed(3));
      rSquared = Number((pearsonR * pearsonR).toFixed(3));
    }

    if (pearsonR >= 0.65) {
      correlationLabel = '強烈正相關 (AI 得分顯著正向引領隔日收盤價格)';
    } else if (pearsonR >= 0.35) {
      correlationLabel = '中度正相關 (AI 得分與隔日價格走勢具方向一致性)';
    } else if (pearsonR >= 0.1) {
      correlationLabel = '微弱正相關 (偏多訊號仍具正向牽引效果)';
    } else if (pearsonR > -0.1) {
      correlationLabel = '無明顯線性相關 (行情處於震盪整理或多空互抵)';
    } else {
      correlationLabel = '負相關走勢 (偏多時遭遇逆勢調節，建議檢驗指標權重)';
    }
  }

  // 6. 多空分組表現統計
  const bullishPoints = points.filter(p => p.aiScore >= 20 || p.predDirection.includes('看漲'));
  const bearishPoints = points.filter(p => p.aiScore <= -20 || p.predDirection.includes('看跌'));
  const neutralPoints = points.filter(p => p.aiScore > -20 && p.aiScore < 20);

  const avgReturnWhenBullish = bullishPoints.length > 0
    ? Number((bullishPoints.reduce((s, p) => s + p.closeChangePct, 0) / bullishPoints.length).toFixed(2))
    : 0;

  const avgReturnWhenBearish = bearishPoints.length > 0
    ? Number((bearishPoints.reduce((s, p) => s + p.closeChangePct, 0) / bearishPoints.length).toFixed(2))
    : 0;

  const hitPoints = points.filter(p => p.isHit === 'Hit (成功)');
  const closedPoints = points.filter(p => p.isHit !== 'Pending');
  const hitRate = closedPoints.length > 0
    ? Number(((hitPoints.length / closedPoints.length) * 100).toFixed(1))
    : (points.length > 0 ? Number(((points.filter(p => (p.aiScore >= 0 && p.closeChangePct >= 0) || (p.aiScore < 0 && p.closeChangePct < 0)).length / points.length) * 100).toFixed(1)) : 0);

  const avgScore = points.length > 0
    ? Number((points.reduce((s, p) => s + p.aiScore, 0) / points.length).toFixed(1))
    : 0;

  return {
    points,
    summary: {
      sampleSize: n,
      pearsonR,
      rSquared,
      correlationLabel,
      hitRate,
      avgReturnWhenBullish,
      avgReturnWhenBearish,
      avgScore,
      bullishPredictionsCount: bullishPoints.length,
      bearishPredictionsCount: bearishPoints.length,
      neutralPredictionsCount: neutralPoints.length
    }
  };
}

export async function loadAndAnalyzePredictionPerformance(options?: { stockId?: string; limit?: number }) {
  const records = await loadPredictions();
  return computePredictionPerformanceData(records, options);
}
