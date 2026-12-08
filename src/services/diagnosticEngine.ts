import { HoldingDiagnosticReport, StockHistoryPoint, StockQuote } from '../types';
import { roundToTick, getTickSize } from './stockService';

/**
 * AI 持股深度診斷引擎 (AI Stock Holding Diagnostic Engine)
 * 依據即時量價、均線排列 (MA5/20/60)、KD 與 RSI 動能指標、布林通道與個別持股成本，
 * 精準運算五大維度量化評分、處置結論、三道作戰關鍵價位與突發劇本 SOP。
 */
export function generateHoldingDiagnosticReport(params: {
  quote: StockQuote;
  history: StockHistoryPoint[];
  holding?: {
    costPrice?: number;
    shares?: number;
    targetPrice?: number;
  };
  sector?: string;
}): HoldingDiagnosticReport {
  const { quote, history, holding, sector = '台股標的' } = params;
  const currentPrice = quote.currentPrice;
  const tick = getTickSize(currentPrice);

  // 1. Calculate History Metrics
  const validHistory = history && history.length > 0 ? [...history] : [];
  const barsCount = validHistory.length;

  // Make sure lastBar reflects live quote price
  if (barsCount > 0) {
    validHistory[barsCount - 1] = {
      ...validHistory[barsCount - 1],
      close: currentPrice,
      open: quote.open || validHistory[barsCount - 1].open,
      high: Math.max(validHistory[barsCount - 1].high, quote.high || currentPrice),
      low: Math.min(validHistory[barsCount - 1].low, quote.low || currentPrice),
      volume: quote.volume || validHistory[barsCount - 1].volume
    };
  }

  const closes = validHistory.map(b => b.close);
  const volumes = validHistory.map(b => b.volume);

  const lastBar = validHistory[barsCount - 1] || {
    date: new Date().toISOString().split('T')[0],
    close: currentPrice,
    open: quote.open || currentPrice,
    high: quote.high || currentPrice,
    low: quote.low || currentPrice,
    volume: quote.volume || 1000
  };

  // 2. Compute Accurate Moving Averages
  const getMA = (period: number) => {
    if (barsCount < period) return currentPrice;
    const slice = closes.slice(barsCount - period);
    const sum = slice.reduce((a, b) => a + b, 0);
    return Number((sum / period).toFixed(2));
  };

  const ma5 = lastBar.ma5 || getMA(5);
  const ma20 = lastBar.ma20 || getMA(20);
  const ma60 = lastBar.ma60 || getMA(60);

  // Previous Moving Averages for Slopes
  const prevBar = validHistory[barsCount - 2] || lastBar;
  const prevMa5 = prevBar.ma5 || (barsCount >= 6 ? closes.slice(barsCount - 6, barsCount - 1).reduce((a, b) => a + b, 0) / 5 : ma5);
  const prevMa20 = prevBar.ma20 || (barsCount >= 21 ? closes.slice(barsCount - 21, barsCount - 1).reduce((a, b) => a + b, 0) / 20 : ma20);
  const prevMa60 = prevBar.ma60 || (barsCount >= 61 ? closes.slice(barsCount - 61, barsCount - 1).reduce((a, b) => a + b, 0) / 60 : ma60);

  const ma5SlopePct = prevMa5 > 0 ? ((ma5 - prevMa5) / prevMa5) * 100 : 0;
  const ma20SlopePct = prevMa20 > 0 ? ((ma20 - prevMa20) / prevMa20) * 100 : 0;
  const ma60SlopePct = prevMa60 > 0 ? ((ma60 - prevMa60) / prevMa60) * 100 : 0;

  const distMA5 = ma5 > 0 ? ((currentPrice - ma5) / ma5) * 100 : 0;
  const distMA20 = ma20 > 0 ? ((currentPrice - ma20) / ma20) * 100 : 0;
  const distMA60 = ma60 > 0 ? ((currentPrice - ma60) / ma60) * 100 : 0;

  const aboveMA5 = currentPrice >= ma5;
  const aboveMA20 = currentPrice >= ma20;
  const aboveMA60 = currentPrice >= ma60;
  const isMaBullish = ma5 >= ma20 && ma20 >= ma60;
  const isMaBearish = ma5 < ma20 && ma20 < ma60;

  // 3. Volume Analysis with Unit Normalization (Lots / 張)
  let normalizedQuoteVol = quote.volume;
  let normalizedAvgVol5 = 0;
  if (barsCount >= 5) {
    const rawSlice = volumes.slice(barsCount - 5);
    const sum = rawSlice.reduce((a, b) => a + b, 0);
    normalizedAvgVol5 = sum / 5;
    // Check if history was in shares (> 50,000) while quote is in lots (< 50,000)
    if (normalizedAvgVol5 > 50000 && normalizedQuoteVol < 50000 && normalizedAvgVol5 / (normalizedQuoteVol || 1) > 200) {
      normalizedAvgVol5 = normalizedAvgVol5 / 1000;
    }
  } else {
    normalizedAvgVol5 = normalizedQuoteVol;
  }
  const avgVol5 = normalizedAvgVol5 > 0 ? normalizedAvgVol5 : (normalizedQuoteVol || 1);
  const volRatio = avgVol5 > 0 ? Number((normalizedQuoteVol / avgVol5).toFixed(2)) : 1.0;

  // 4. KD (Stochastic 9, 3, 3) & RSI (14) Indicators
  let kVal = 50;
  let dVal = 50;
  let rsi14 = 50;

  if (lastBar.k !== undefined && lastBar.d !== undefined) {
    kVal = Number(lastBar.k.toFixed(1));
    dVal = Number(lastBar.d.toFixed(1));
  } else if (barsCount >= 9) {
    let rollingK = 50;
    let rollingD = 50;
    for (let i = 0; i < barsCount; i++) {
      if (i >= 8) {
        const kSlice = validHistory.slice(i - 8, i + 1);
        const minL = Math.min(...kSlice.map(b => b.low));
        const maxH = Math.max(...kSlice.map(b => b.high));
        const rsv = maxH > minL ? ((validHistory[i].close - minL) / (maxH - minL)) * 100 : 50;
        rollingK = (2 / 3) * rollingK + (1 / 3) * rsv;
        rollingD = (2 / 3) * rollingD + (1 / 3) * rollingK;
      }
    }
    kVal = Number(rollingK.toFixed(1));
    dVal = Number(rollingD.toFixed(1));
  }

  if (lastBar.rsi !== undefined) {
    rsi14 = Number(lastBar.rsi.toFixed(1));
  } else if (barsCount >= 15) {
    let gains = 0;
    let losses = 0;
    for (let i = barsCount - 14; i < barsCount; i++) {
      const diff = validHistory[i].close - validHistory[i - 1].close;
      if (diff > 0) gains += diff;
      else losses += Math.abs(diff);
    }
    const avgGain = gains / 14;
    const avgLoss = losses / 14;
    rsi14 = avgLoss === 0 ? 100 : Number((100 - (100 / (1 + (avgGain / (avgLoss || 0.0001))))).toFixed(1));
  }

  // 5. Bollinger Bands (20, 2)
  const bbUpper = lastBar.bbUpper || Number((ma20 * 1.05).toFixed(2));
  const bbLower = lastBar.bbLower || Number((ma20 * 0.95).toFixed(2));
  const bbRange = Math.max(0.1, bbUpper - bbLower);
  const bbPercentB = Number(((currentPrice - bbLower) / bbRange).toFixed(2));

  // 6. Holding PnL Calculation (if user entered cost/shares)
  const costPrice = holding?.costPrice && holding.costPrice > 0 ? holding.costPrice : undefined;
  const shares = holding?.shares && holding.shares > 0 ? holding.shares : undefined; // 張數
  let totalCost: number | undefined;
  let marketValue: number | undefined;
  let unrealizedPnL: number | undefined;
  let unrealizedPnLPct: number | undefined;

  if (costPrice && shares) {
    const totalShares = shares * 1000;
    totalCost = Math.round(costPrice * totalShares);
    marketValue = Math.round(currentPrice * totalShares);
    unrealizedPnL = marketValue - totalCost;
    unrealizedPnLPct = Number((((currentPrice - costPrice) / costPrice) * 100).toFixed(2));
  } else if (costPrice) {
    unrealizedPnLPct = Number((((currentPrice - costPrice) / costPrice) * 100).toFixed(2));
  }

  // =========================================================================
  // 7. Multi-Factor Health Score Architecture (五大維度量化評分，滿分 100)
  // =========================================================================
  const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

  // --- Dimension 1: Trend & MA Alignment (均線與趨勢結構, 權重 30 分) ---
  let trendScore = 15.0; // Base: 15
  // Continuous distance to MA20 (+/- 6)
  trendScore += clamp(distMA20 * 0.5, -6, 6);
  // Continuous distance to MA5 (+/- 3)
  trendScore += clamp(distMA5 * 0.3, -3, 3);
  // Continuous distance to MA60 (+/- 3)
  trendScore += clamp(distMA60 * 0.2, -3, 3);
  // Moving average alignment bonus/penalty (+/- 2.5)
  trendScore += isMaBullish ? 2.5 : isMaBearish ? -2.5 : 0;
  // MA20 Slope (+/- 1.5)
  trendScore += ma20SlopePct > 0.05 ? 1.5 : ma20SlopePct < -0.05 ? -1.5 : 0;
  trendScore = clamp(Number(trendScore.toFixed(1)), 2, 30);

  // --- Dimension 2: Momentum KD & RSI (動能雙指標, 權重 25 分) ---
  let momentumScore = 12.5; // Base: 12.5
  if (kVal > dVal) {
    momentumScore += (kVal <= 35 ? 4.5 : kVal <= 75 ? 3.5 : 2.0);
  } else {
    momentumScore -= (kVal > 75 ? 4.5 : kVal >= 35 ? 2.5 : 3.0);
  }
  momentumScore += clamp((rsi14 - 50) * 0.12, -4, 4);
  // Oversold rebound cushion: extreme oversold (RSI < 25) with mild/shrinking volume
  if (rsi14 < 25 && volRatio < 1.1) {
    momentumScore += 3.5; // 超跌量縮反彈蓄勢
  }
  momentumScore = clamp(Number(momentumScore.toFixed(1)), 2, 25);

  // --- Dimension 3: Volume & Chip Flow (量價籌碼力道, 權重 20 分) ---
  let volumeScore = 10.0; // Base: 10
  const pct = quote.percentDiff;
  // Relative price resilience against broader tech market swing
  if (pct >= 0) volumeScore += 4.0;
  else if (pct >= -2.0) volumeScore += 2.5; // Highly resilient (抗跌龍頭)
  else if (pct >= -5.0) volumeScore += 0.5;
  else if (pct >= -8.0) volumeScore -= 2.0;
  else volumeScore -= 4.0; // severe drop

  // Volume synergy
  if (pct > 0 && volRatio >= 1.2) volumeScore += 3.5; // 價量齊揚
  else if (pct < 0 && volRatio < 0.8) volumeScore += 3.0; // 量縮良性回檔洗盤
  else if (pct < 0 && volRatio >= 1.4) volumeScore -= 3.5; // 爆量下殺調節
  volumeScore = clamp(Number(volumeScore.toFixed(1)), 2, 20);

  // --- Dimension 4: Bollinger Band & Volatility (布林通道位階, 權重 15 分) ---
  let bandScore = 7.5; // Base: 7.5
  bandScore += clamp((bbPercentB - 0.5) * 8, -5, 5);
  if (bbPercentB < 0.15 && rsi14 < 30) {
    bandScore += 1.5; // 下軌技術支撐測試
  }
  bandScore = clamp(Number(bandScore.toFixed(1)), 1.5, 15);

  // --- Dimension 5: Holding Buffer / Position Level (成本保護或波段位階, 權重 10 分) ---
  let holdingBufferScore = 5.0; // Base: 5
  if (unrealizedPnLPct !== undefined) {
    if (unrealizedPnLPct >= 15) holdingBufferScore += 5.0; // Strong profit buffer (+15%)
    else if (unrealizedPnLPct >= 5) holdingBufferScore += 3.0; // Safe profit buffer (+5%~+15%)
    else if (unrealizedPnLPct >= 0) holdingBufferScore += 1.0; // Breakeven
    else if (unrealizedPnLPct >= -5) holdingBufferScore -= 1.5; // Small drawdown (-1%~-5%)
    else if (unrealizedPnLPct >= -10) holdingBufferScore -= 3.5; // Approaching stop loss (-5%~-10%)
    else holdingBufferScore -= 5.0; // Deep loss, emergency discipline (<-10%)
  } else {
    // Grounded in 20-day high-low relative price position
    const recent20 = validHistory.slice(-20);
    if (recent20.length >= 5) {
      const min20 = Math.min(...recent20.map(b => b.low));
      const max20 = Math.max(...recent20.map(b => b.high));
      const pos20 = max20 > min20 ? (currentPrice - min20) / (max20 - min20) : 0.5;
      holdingBufferScore = 2.5 + pos20 * 5.5;
    }
  }
  holdingBufferScore = clamp(Number(holdingBufferScore.toFixed(1)), 1, 10);

  // Sum Total Health Score (0 ~ 100)
  const rawTotal = trendScore + momentumScore + volumeScore + bandScore + holdingBufferScore;
  const healthScore = Math.max(10, Math.min(98, Math.round(rawTotal)));

  const scoreBreakdown = {
    trendScore: Math.round(trendScore),
    momentumScore: Math.round(momentumScore),
    volumeScore: Math.round(volumeScore),
    bandScore: Math.round(bandScore),
    holdingBufferScore: Math.round(holdingBufferScore),
    totalScore: healthScore
  };

  // =========================================================================
  // 8. Tactical Support & Resistance Pricing (作戰防守與獲利點)
  // =========================================================================
  let rawDefense = aboveMA20 ? Math.max(ma20 * 0.985, currentPrice * 0.955) : currentPrice * 0.94;
  if (costPrice && costPrice < currentPrice && costPrice > rawDefense) {
    // If in profit, raise defense to breakeven or lock gains
    rawDefense = Math.max(rawDefense, costPrice * 1.015);
  }
  const defensePoint = roundToTick(rawDefense, tick);

  // First Target (第一道分批停利或壓力位)
  let rawTarget1 = Math.max(currentPrice * 1.045, bbUpper);
  if (rawTarget1 <= currentPrice) rawTarget1 = currentPrice * 1.05;
  const firstTarget = roundToTick(rawTarget1, tick);

  // Second Target (波段主升段目標價)
  const rawTarget2 = firstTarget + (firstTarget - defensePoint) * 1.2;
  const secondTarget = roundToTick(rawTarget2, tick);

  // Risk / Reward Ratio (獲利空間 : 風險空間)
  const potentialGain = Math.max(0.5, firstTarget - currentPrice);
  const potentialRisk = Math.max(0.5, currentPrice - defensePoint);
  const rrValue = (potentialGain / potentialRisk).toFixed(1);
  const riskRewardRatio = `${rrValue} : 1`;

  // =========================================================================
  // 9. Action Verdict Determination
  // =========================================================================
  let verdict: HoldingDiagnosticReport['verdict'] = 'NEUTRAL_WAIT';
  let verdictLabel = '⏳ 震盪觀望 (區間游移)';
  let verdictColor = 'text-amber-400 bg-amber-500/10 border-amber-500/30';
  let verdictSummary = '';

  if (healthScore >= 68) {
    if (kVal >= 80 && rsi14 >= 72) {
      verdict = 'PROFIT_TAKE';
      verdictLabel = '💰 逢高減碼 (超買調節)';
      verdictColor = 'text-amber-300 bg-amber-500/20 border-amber-500/40';
      verdictSummary = `股價強勢推升（AI綜合健康度 ${healthScore} 分），但 KD (${kVal}) 與 RSI (${rsi14}) 已進入高檔超買鈍化區，建議保有底倉並於接近壓力點分批獲利調節。`;
    } else {
      verdict = 'STRONG_HOLD';
      verdictLabel = '🚀 強勢續抱 (多頭推升)';
      verdictColor = 'text-red-400 bg-red-500/20 border-red-500/40';
      verdictSummary = `技術面呈多頭排列，AI 綜合健康度達 ${healthScore} 分，股價穩居月線 (MA20 ${ma20.toFixed(1)}) 之上，多方動能充沛，建議持股續抱擴大波段獲利。`;
    }
  } else if (healthScore <= 32) {
    if (currentPrice < ma20 || (unrealizedPnLPct !== undefined && unrealizedPnLPct < -8)) {
      verdict = 'STOP_LOSS';
      verdictLabel = '⚠️ 破線停損 (紀律避險)';
      verdictColor = 'text-emerald-400 bg-emerald-500/20 border-emerald-500/40';
      verdictSummary = `AI 綜合健康度僅 ${healthScore} 分，已跌破關鍵月線或承受深幅回撤，下行風險驟增，建議嚴守防守價位 ${defensePoint} 元，降低部位保留現金。`;
    } else {
      verdict = 'NEUTRAL_WAIT';
      verdictLabel = '⏳ 觀望防守 (縮小部位)';
      verdictColor = 'text-slate-300 bg-slate-800 border-slate-700';
      verdictSummary = `技術面進入弱勢整理（AI健康度 ${healthScore} 分），多空分水嶺尚未收復，切勿急躁盲目攤平，靜待量縮築底與 KD 黃金交叉再做佈局。`;
    }
  } else {
    // 33 ~ 67
    if ((aboveMA20 && kVal < 45 && volRatio < 1.0) || (rsi14 < 28 && volRatio < 0.95 && pct > -4.5)) {
      verdict = 'BUY_MORE';
      verdictLabel = '💎 拉回分批加碼 (價值承接)';
      verdictColor = 'text-sky-400 bg-sky-500/20 border-sky-500/40';
      verdictSummary = `中多格局未遭破壞（AI健康度 ${healthScore} 分），當前為量縮良性拉回支撐，指標出現超跌築底反彈跡象，適合逢低建立防守部位。`;
    } else {
      verdict = 'NEUTRAL_WAIT';
      verdictLabel = '⏳ 區間震盪 (續抱觀察)';
      verdictColor = 'text-amber-300 bg-amber-500/10 border-amber-500/30';
      verdictSummary = `股價於布林通道中軸附近常態整理（AI健康度 ${healthScore} 分），多空拉鋸尚未表態，請以防守價位 ${defensePoint} 元為底線，保持耐心以靜制動。`;
    }
  }

  // =========================================================================
  // 10. Multi-Factor Breakdown Details
  // =========================================================================
  const technicalTrend = {
    status: isMaBullish ? ('bullish' as const) : isMaBearish ? ('bearish' as const) : ('neutral' as const),
    title: isMaBullish ? '多頭排列強勢格局' : isMaBearish ? '空頭發散疲弱架構' : '多空糾結箱型整理',
    description: `5日線 ${ma5.toFixed(1)} 元 (${aboveMA5 ? '站上' : '跌破'})、20日月線 ${ma20.toFixed(1)} 元 (${aboveMA20 ? '站上' : '跌破'})、60日季線 ${ma60.toFixed(1)} 元 (${aboveMA60 ? '站上' : '跌破'})。`,
    ma5Status: aboveMA5 ? `股價高於 5MA (+${distMA5.toFixed(1)}%)，短線動能偏強` : `跌破 5MA (${distMA5.toFixed(1)}%)，短線面臨修正`,
    ma20Status: aboveMA20 ? `穩居月線之上 (+${distMA20.toFixed(1)}%)，中期多頭生命線支撐良好` : `跌破月線 (${distMA20.toFixed(1)}%)，中期進入防守整理`,
    ma60Status: aboveMA60 ? `長多趨勢向上 (+${distMA60.toFixed(1)}%)，具備波段安全墊` : `位於季線之下 (${distMA60.toFixed(1)}%)，長線套牢籌碼尚待消化`
  };

  const chipVolume = {
    status: volRatio >= 1.2 && pct > 0 ? ('bullish' as const) : (volRatio >= 1.3 && pct < 0 ? ('bearish' as const) : ('neutral' as const)),
    title: volRatio >= 1.3 ? `成交量能顯著放大 (${volRatio} 倍)` : volRatio <= 0.75 ? `成交量能呈現量縮 (${volRatio} 倍)` : '量能平穩常態運行',
    description: `當日成交量約 ${quote.volume.toLocaleString()} 張，相較 5 日均量 ${Math.round(avgVol5).toLocaleString()} 張約為 ${volRatio} 倍。${
      volRatio >= 1.3 && pct > 0 ? '價量齊揚，買盤追價意願強烈。' : volRatio >= 1.3 && pct < 0 ? '長黑帶量殺盤，短線賣壓調節沉重。' : volRatio < 0.75 && pct < 0 ? '量縮良性洗盤，主力無恐慌拋售跡象。' : '量能沉澱，市場等待進一步方向指引。'
    }`
  };

  const momentumKD = {
    status: kVal > dVal ? ('bullish' as const) : ('bearish' as const),
    title: kVal > dVal ? (kVal > 80 ? 'KD 高檔強軋空鈍化' : 'KD 金叉動能擴張') : (kVal < 25 ? 'KD 低檔超賣築底' : 'KD 死叉動能修正'),
    description: `日 KD 指標：K值 ${kVal} / D值 ${dVal}，RSI(14)：${rsi14}。${
      kVal > dVal ? '多方動能主導盤面節奏，短線指標向上發散。' : '空方動能壓制，短線需防範回測回檔風險。'
    }`,
    kVal,
    dVal
  };

  // Valuation using real official TWSE/TPEx data when available
  const liveFund = quote.fundamentals?.isLive ? quote.fundamentals : null;
  let valuation: HoldingDiagnosticReport['valuation'];

  if (liveFund) {
    const pe = liveFund.peRatio;
    const pb = liveFund.pbRatio;
    const divYield = liveFund.dividendYield;
    const eps = liveFund.eps;
    const yoy = liveFund.revenueYoY ?? liveFund.cumRevenueYoY ?? null;

    const peLevel =
      pe === null || pe <= 0
        ? '無本益比 (ETF/虧損)'
        : pe < 15
        ? '低估具安全邊際'
        : pe <= 22
        ? '合理估值區間'
        : pe <= 32
        ? '成長溢價區間'
        : '估值偏高警戒';

    const detailParts: string[] = [];
    if (pe !== null && pe > 0) detailParts.push(`官方本益比 ${pe.toFixed(2)} 倍`);
    if (pb !== null) detailParts.push(`股價淨值比 ${pb.toFixed(2)} 倍`);
    if (divYield !== null) detailParts.push(`殖利率 ${divYield.toFixed(2)}%`);
    if (eps !== null) detailParts.push(`累計 EPS ${eps.toFixed(2)} 元${liveFund.financialPeriod ? `（${liveFund.financialPeriod}）` : ''}`);
    if (yoy !== null) detailParts.push(`營收年增率 ${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}%`);

    valuation = {
      peRatio: pe,
      pbRatio: pb,
      dividendYield: divYield,
      eps,
      financialPeriod: liveFund.financialPeriod,
      revenueYoY: yoy,
      peLevel,
      evaluationText: detailParts.length > 0
        ? `${detailParts.join('、')}。資料來源：${liveFund.source}${liveFund.peDate ? `（基準日 ${liveFund.peDate}）` : ''}。`
        : `目前「${sector}」官方尚無本益比與財報揭露資料。`,
      source: liveFund.source,
      isLive: true
    };
  } else {
    valuation = {
      peRatio: null,
      peLevel: '暫無官方財報資料',
      evaluationText: `目前無法取得官方本益比與最新財報（可能為 ETF、權證或離線模式），請以技術面與量價結構為主要依據。`,
      isLive: false
    };
  }

  // 11. Action Scenarios (處置劇本 SOP)
  const scenarios = {
    breakout: `若盤中放量衝破第一目標價 ${firstTarget} 元，可順勢將防守價位上移至 ${ma5.toFixed(1)} 元鎖定獲利，剩餘部位續抱上看 ${secondTarget} 元。`,
    pullback: `若拉回跌破防守價位 ${defensePoint} 元（或月線跌破逾 2%），切勿心存僥倖，應立即啟動紀律減碼，防範資金部位遭受擴大侵蝕。`,
    warning: `留意高檔若出現「爆量長黑收最低」或日 KD 於 80 以上形成死亡交叉，為主力資金出貨警訊，應先行收回 50% 現金部位。`
  };

  const now = new Date();
  const pad = (n: number) => n.toString().padStart(2, '0');
  const generatedAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

  return {
    stockId: quote.stockId,
    stockName: quote.name,
    symbol: quote.symbol,
    sector,
    currentPrice,
    prevClose: quote.prevClose,
    priceDiff: quote.priceDiff,
    percentDiff: quote.percentDiff,
    volume: quote.volume,
    costPrice,
    shares,
    totalCost,
    marketValue,
    unrealizedPnL,
    unrealizedPnLPct,
    healthScore,
    verdict,
    verdictLabel,
    verdictColor,
    verdictSummary,
    defensePoint,
    defenseRationale: `以月線生命線 (MA20 ${ma20.toFixed(1)}) 與合理標準差推算之核心支撐防線`,
    firstTarget,
    secondTarget,
    riskRewardRatio,
    technicalTrend,
    chipVolume,
    momentumKD,
    valuation,
    scenarios,
    scoreBreakdown,
    generatedAt
  };
}
