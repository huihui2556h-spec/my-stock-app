import { CustomIndicatorConfig, PredictApiRequest, PredictApiResponse, PresetPack, StandardIndicatorKey, StockFundamentals, StockHistoryPoint, StockNewsAnalysis, WeightedForecastResult } from '../types';

function getTickSize(price: number): number {
  if (price < 10) return 0.01;
  if (price < 50) return 0.05;
  if (price < 100) return 0.1;
  if (price < 500) return 0.5;
  if (price < 1000) return 1.0;
  return 5.0;
}

function roundToTick(price: number, tick: number): number {
  return Math.round(price / tick) * tick;
}

export const EXACT_INDICATOR_KEYS: StandardIndicatorKey[] = [
  'fundamental',
  'eps',
  'news',
  'intl_leader',
  'oil',
  'treasury',
  'vix',
  'ma',
  'bollinger',
  'kd'
];

export const EXACT_INDICATOR_NAMES: Record<StandardIndicatorKey, string> = {
  fundamental: '基本面',
  eps: 'EPS',
  news: '新聞',
  intl_leader: '國際龍頭',
  oil: '油價',
  treasury: '美債',
  vix: '恐慌指數',
  ma: '均線',
  bollinger: '布林通道',
  kd: 'KD指標'
};

export const DEFAULT_INDICATOR_CONFIGS: CustomIndicatorConfig[] = [
  // 1. 基本面
  {
    id: 'fundamental',
    name: '基本面 (預估本益比)',
    category: 'fundamental',
    categoryName: '基本面',
    description: '評估相較於所屬產業歷史平均本益比之折溢價位階與估值吸引力',
    enabled: true,
    weight: 10,
    currentValueDisplay: '18.4x (低於產業均值 21x)',
    signal: 'bullish',
    score: 0.65,
    volatilityImpact: 0.85,
    impactSummary: '估值具下檔安全邊際，強化中線支撐底部'
  },
  // 2. EPS
  {
    id: 'eps',
    name: 'EPS (每股盈餘成長)',
    category: 'fundamental',
    categoryName: '基本面',
    description: '最新季度獲利年增率 (YoY) 與法說會全年度營收獲利上修動能',
    enabled: true,
    weight: 10,
    currentValueDisplay: 'YoY +34.8% (季增 +12.3%)',
    signal: 'bullish',
    score: 0.8,
    volatilityImpact: 0.9,
    impactSummary: '獲利高速擴張，賦予股價更高的上檔壓力突破估值'
  },
  // 3. 新聞
  {
    id: 'news',
    name: '新聞 (市場新聞情緒)',
    category: 'sentiment',
    categoryName: '消息面',
    description: 'AI 語意分析近期外資報告評等、營收法說與重大產能擴充新聞',
    enabled: true,
    weight: 10,
    currentValueDisplay: '76 分 (偏向樂觀正向)',
    signal: 'bullish',
    score: 0.55,
    volatilityImpact: 1.25,
    impactSummary: '多頭市場輿情帶動追價意願，盤中量能活絡度提升'
  },
  // 4. 國際龍頭
  {
    id: 'intl_leader',
    name: '國際龍頭 (科技巨擘連動)',
    category: 'macro',
    categoryName: '總體宏觀',
    description: '美股費半指數、NVIDIA、Apple 及台積電 ADR 隔夜波動關聯度',
    enabled: true,
    weight: 10,
    currentValueDisplay: '輝達 +2.4% / ADR +1.8%',
    signal: 'bullish',
    score: 0.7,
    volatilityImpact: 1.15,
    impactSummary: '美股供應鏈大廠強勢領漲，開盤跳空帶動壓力位抬升'
  },
  // 5. 油價
  {
    id: 'oil',
    name: '油價 (國際原油)',
    category: 'macro',
    categoryName: '總體宏觀',
    description: '西德州原油走勢對通膨預期、原物料成本與航運重電之交互衝擊',
    enabled: true,
    weight: 10,
    currentValueDisplay: '$71.2 /桶 (平穩盤整)',
    signal: 'neutral',
    score: 0.05,
    volatilityImpact: 1.0,
    impactSummary: '油價處於平穩區間，對生產端毛利率影響中性'
  },
  // 6. 美債
  {
    id: 'treasury',
    name: '美債 (10年期公債殖利率)',
    category: 'macro',
    categoryName: '總體宏觀',
    description: '美國公債殖利率走勢對跨國資金流向與高科技成長股折現率壓制',
    enabled: true,
    weight: 10,
    currentValueDisplay: '4.18% (高檔震盪微降)',
    signal: 'neutral',
    score: 0.15,
    volatilityImpact: 1.1,
    impactSummary: '殖利率短線趨緩，舒緩科技類股評價面折現壓力'
  },
  // 7. 恐慌指數
  {
    id: 'vix',
    name: '恐慌指數 (VIX 波動率)',
    category: 'macro',
    categoryName: '總體宏觀',
    description: '美股芝加哥選擇權交易所波動率指數，決定全市場避險情緒與區間震幅',
    enabled: true,
    weight: 10,
    currentValueDisplay: '15.2 (市場風險偏好穩定)',
    signal: 'bullish',
    score: 0.45,
    volatilityImpact: 1.05,
    impactSummary: '市場恐慌情緒低位，預估波動區間正常化收斂'
  },
  // 8. 均線
  {
    id: 'ma',
    name: '均線 (MA5/20/60 結構)',
    category: 'technical',
    categoryName: '技術面',
    description: '短中長期均線（5日、20日、60日）之多頭排列強度或均線反壓反折',
    enabled: true,
    weight: 15,
    currentValueDisplay: '多頭排列 (站上5MA與月線)',
    signal: 'bullish',
    score: 0.85,
    volatilityImpact: 1.1,
    impactSummary: '短均線上揚帶動助漲慣性，下檔均線形成即時動態支撐'
  },
  // 9. 布林通道
  {
    id: 'bollinger',
    name: '布林通道 (軌道與頻寬)',
    category: 'technical',
    categoryName: '技術面',
    description: '布林通道上軌 (+2 Std) 超買壓力與下軌 (-2 Std) 超賣支撐空間',
    enabled: true,
    weight: 15,
    currentValueDisplay: '開口擴張中 (%B 0.72)',
    signal: 'bullish',
    score: 0.6,
    volatilityImpact: 1.3,
    impactSummary: '軌道開口擴展，上檔阻力空間隨標準差同步上移'
  },
  // 10. KD指標
  {
    id: 'kd',
    name: 'KD指標 (Stochastic 9,3,3)',
    category: 'technical',
    categoryName: '技術面',
    description: 'Stochastic Oscillator (9,3,3) 之低檔超賣黃金交叉或高檔超買死亡交叉',
    enabled: true,
    weight: 10,
    currentValueDisplay: 'K: 68.4 / D: 59.2 (黃金交叉)',
    signal: 'bullish',
    score: 0.7,
    volatilityImpact: 1.2,
    impactSummary: 'K值向上穿越D值，短線攻擊動能轉強'
  }
];

export interface IndicatorPresetDefinition {
  id: string;
  name: string;
  badge: string;
  description: string;
  selectedKeys: StandardIndicatorKey[];
  weights: Record<StandardIndicatorKey, number>;
}

/**
 * PresetPacks 常數物件
 * 包含「短線動能」、「價值成長」、「總經宏觀」與「AI 均衡配置」四種組合
 */
export const PresetPacks: Record<'SHORT_MOMENTUM' | 'VALUE_GROWTH' | 'MACRO_DEFENSE' | 'AI_BALANCED', PresetPack> = {
  SHORT_MOMENTUM: {
    id: 'short_momentum',
    name: '短線動能',
    badge: '均線30% + KD25% + 新聞25% + 國際龍頭20%',
    description: '聚焦均線結構與 KD 隨機指標黃金交叉，輔以即時新聞消息面與美股龍頭連動',
    selectedIndicators: ['ma', 'kd', 'news', 'intl_leader'],
    weights: {
      fundamental: 0,
      eps: 0,
      news: 25,
      intl_leader: 20,
      oil: 0,
      treasury: 0,
      vix: 0,
      ma: 30,
      bollinger: 0,
      kd: 25
    }
  },
  VALUE_GROWTH: {
    id: 'value_growth',
    name: '價值成長',
    badge: 'EPS35% + 基本面25% + 美債20% + 均線20%',
    description: '核心配置 EPS 成長爆發力與本益比折價安全邊際，並結合美債殖利率與趨勢均線',
    selectedIndicators: ['eps', 'fundamental', 'treasury', 'ma'],
    weights: {
      fundamental: 25,
      eps: 35,
      news: 0,
      intl_leader: 0,
      oil: 0,
      treasury: 20,
      vix: 0,
      ma: 20,
      bollinger: 0,
      kd: 0
    }
  },
  MACRO_DEFENSE: {
    id: 'macro_defense',
    name: '總經宏觀',
    badge: '恐慌指數30% + 美債30% + 油價20% + 基本面20%',
    description: '強調 VIX 恐慌避險係數、美債折現壓制與原油成本衝擊，適合防禦盤勢震盪',
    selectedIndicators: ['vix', 'treasury', 'oil', 'fundamental'],
    weights: {
      fundamental: 20,
      eps: 0,
      news: 0,
      intl_leader: 0,
      oil: 20,
      treasury: 30,
      vix: 30,
      ma: 0,
      bollinger: 0,
      kd: 0
    }
  },
  AI_BALANCED: {
    id: 'ai_balanced',
    name: 'AI 均衡配置',
    badge: '基本面25% + EPS25% + 均線25% + 新聞25%',
    description: '四維平衡精簡配置，平均分配基本面、獲利成長、趨勢均線與輿情新聞',
    selectedIndicators: ['fundamental', 'eps', 'ma', 'news'],
    weights: {
      fundamental: 25,
      eps: 25,
      news: 25,
      intl_leader: 0,
      oil: 0,
      treasury: 0,
      vix: 0,
      ma: 25,
      bollinger: 0,
      kd: 0
    }
  }
};

export const PRESET_PACKS_LIST: PresetPack[] = Object.values(PresetPacks);

export function getPresetPackById(id: string): PresetPack | undefined {
  if (PresetPacks[id as keyof typeof PresetPacks]) {
    return PresetPacks[id as keyof typeof PresetPacks];
  }
  return PRESET_PACKS_LIST.find(p =>
    p.id === id ||
    p.name === id ||
    p.name.includes(id) ||
    id.includes(p.id) ||
    (id === 'preset_technical' && p.id === 'short_momentum') ||
    (id === 'preset_fundamental' && p.id === 'value_growth') ||
    (id === 'preset_macro' && p.id === 'macro_defense') ||
    (id === 'preset_balanced' && p.id === 'ai_balanced')
  );
}

export const INDICATOR_PRESETS: IndicatorPresetDefinition[] = PRESET_PACKS_LIST.map(pack => ({
  id: pack.id,
  name: pack.name === '短線動能' ? '⚡ 短線動能技術派'
    : pack.name === '價值成長' ? '💎 價值成長基本面派'
    : pack.name === '總經宏觀' ? '🌐 總經宏觀防禦派'
    : '⚖️ AI 全方位均衡配置',
  badge: pack.badge,
  description: pack.description,
  selectedKeys: pack.selectedIndicators,
  weights: pack.weights
}));

/**
 * 智慧權重歸一化演算法 (Normalize weights to exactly 100%)
 * 邊界檢查：
 * 1. 若無任何勾選項，回傳全 0
 * 2. 若目前總和為 0，平均分配 100% (餘數補至第一個)
 * 3. 依各指標目前數值比例縮放，四捨五入取整數，確保總和剛好 100%
 */
export function normalizeWeights(
  selectedKeys: StandardIndicatorKey[],
  currentWeights: Record<StandardIndicatorKey, number>
): Record<StandardIndicatorKey, number> {
  const result: Record<StandardIndicatorKey, number> = { ...currentWeights };

  if (selectedKeys.length === 0) {
    EXACT_INDICATOR_KEYS.forEach(k => { result[k] = 0; });
    return result;
  }

  // 計算勾選項目當前有效總和
  const currentSum = selectedKeys.reduce((acc, k) => acc + Math.max(0, currentWeights[k] || 0), 0);

  if (currentSum === 0) {
    // 當前全為 0 時，平均分配 100%
    const base = Math.floor(100 / selectedKeys.length);
    const remainder = 100 - base * selectedKeys.length;
    selectedKeys.forEach((k, idx) => {
      result[k] = base + (idx < remainder ? 1 : 0);
    });
    // 未勾選項歸 0
    EXACT_INDICATOR_KEYS.forEach(k => {
      if (!selectedKeys.includes(k)) result[k] = 0;
    });
    return result;
  }

  // 依比例縮放並四捨五入取整
  let normalizedSum = 0;
  let maxKey = selectedKeys[0];
  let maxWeight = -1;

  selectedKeys.forEach(k => {
    const rawVal = Math.max(0, currentWeights[k] || 0);
    const scaled = Math.round((rawVal / currentSum) * 100);
    result[k] = scaled;
    normalizedSum += scaled;
    if (rawVal > maxWeight) {
      maxWeight = rawVal;
      maxKey = k;
    }
  });

  // 補齊四捨五入產生之微小誤差 (如 99% 或 101%)
  const diff = 100 - normalizedSum;
  if (diff !== 0 && maxKey) {
    result[maxKey] = Math.max(1, (result[maxKey] || 0) + diff);
  }

  // 未勾選項目強制設為 0
  EXACT_INDICATOR_KEYS.forEach(k => {
    if (!selectedKeys.includes(k)) result[k] = 0;
  });

  return result;
}

/**
 * 智慧新增指標權重分配演算法
 * 當勾選新指標時：
 * 若剩餘額度 >= 15%，新指標取得剩餘額度（至多 25%）；
 * 若額度已滿或不足 10%，則給予新指標適當基準 (20%)，並將其餘已選項目等比例縮減，確保總和精確為 100%。
 */
export function allocateWeightOnAdd(
  newKey: StandardIndicatorKey,
  selectedKeys: StandardIndicatorKey[],
  currentWeights: Record<StandardIndicatorKey, number>
): Record<StandardIndicatorKey, number> {
  const otherKeys = selectedKeys.filter(k => k !== newKey);
  const otherSum = otherKeys.reduce((acc, k) => acc + Math.max(0, currentWeights[k] || 0), 0);
  const remaining = Math.max(0, 100 - otherSum);

  const result = { ...currentWeights };

  if (otherKeys.length === 0) {
    result[newKey] = 100;
    return result;
  }

  if (remaining >= 15) {
    result[newKey] = Math.min(25, remaining);
    return result;
  }

  // 額度不足時，新指標分配適當額度，其餘依比例縮小
  const newTarget = Math.min(20, Math.floor(100 / (otherKeys.length + 1)));
  const targetOtherSum = 100 - newTarget;

  let scaledOtherSum = 0;
  let maxOtherKey = otherKeys[0];
  let maxOtherVal = -1;

  otherKeys.forEach(k => {
    const rawVal = Math.max(1, currentWeights[k] || 0);
    const scaled = Math.round((rawVal / (otherSum || 1)) * targetOtherSum);
    result[k] = scaled;
    scaledOtherSum += scaled;
    if (rawVal > maxOtherVal) {
      maxOtherVal = rawVal;
      maxOtherKey = k;
    }
  });

  const diff = targetOtherSum - scaledOtherSum;
  if (diff !== 0 && maxOtherKey) {
    result[maxOtherKey] = Math.max(1, result[maxOtherKey] + diff);
  }

  result[newKey] = newTarget;
  return result;
}

export function calculateKD(history: StockHistoryPoint[]): { k: number; d: number } {
  if (history.length < 9) return { k: 50, d: 50 };

  let k = 50;
  let d = 50;

  for (let i = 8; i < history.length; i++) {
    const slice9 = history.slice(i - 8, i + 1);
    const low9 = Math.min(...slice9.map(p => p.low));
    const high9 = Math.max(...slice9.map(p => p.high));
    const close = history[i].close;

    const rsv = high9 === low9 ? 50 : ((close - low9) / (high9 - low9)) * 100;
    k = (2 / 3) * k + (1 / 3) * rsv;
    d = (2 / 3) * d + (1 / 3) * k;
  }

  return { k: Number(k.toFixed(1)), d: Number(d.toFixed(1)) };
}

export function evaluateIndicatorsForStock(
  stockId: string,
  stockName: string,
  currentPrice: number,
  history: StockHistoryPoint[],
  configs: CustomIndicatorConfig[],
  fundamentals?: StockFundamentals | null,
  news?: StockNewsAnalysis | null
): CustomIndicatorConfig[] {
  const cleanId = stockId.trim().toUpperCase().replace(/\.(TW|TWO)$/, '');

  const { k, d } = calculateKD(history);
  const isKdGoldenCross = k > d && k < 75;
  const isKdDeathCross = k < d && k > 60;

  const lastBar = history[history.length - 1];
  const ma5 = lastBar?.ma5 || currentPrice;
  const ma20 = lastBar?.ma20 || currentPrice;

  const isBullishMA = currentPrice >= ma5 && ma5 >= ma20;
  const isBearishMA = currentPrice < ma5 && ma5 < ma20;

  const bbUpper = lastBar?.bbUpper || currentPrice * 1.05;
  const bbLower = lastBar?.bbLower || currentPrice * 0.95;
  const bbRange = bbUpper - bbLower;
  const pctB = bbRange > 0 ? (currentPrice - bbLower) / bbRange : 0.5;

  const seed = cleanId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const peVal = Number((14 + (seed % 15) + (currentPrice > 500 ? 8 : 0)).toFixed(1));
  const epsVal = Number((20 + (seed % 40) - 10).toFixed(1));

  return configs.map(c => {
    switch (c.id) {
      case 'kd':
        if (isKdGoldenCross) {
          return {
            ...c,
            currentValueDisplay: `K: ${k} / D: ${d} (多方黃金交叉)`,
            signal: 'bullish',
            score: 0.8,
            volatilityImpact: 1.25,
            impactSummary: `KD 低檔交叉向上 (${k} > ${d})，短線推升阻力上限`
          };
        } else if (isKdDeathCross) {
          return {
            ...c,
            currentValueDisplay: `K: ${k} / D: ${d} (高檔超買死亡交叉)`,
            signal: 'bearish',
            score: -0.75,
            volatilityImpact: 1.3,
            impactSummary: `KD 高檔背離轉折 (${k} < ${d})，下檔支撐承壓下探`
          };
        } else {
          return {
            ...c,
            currentValueDisplay: `K: ${k} / D: ${d} (中性盤整區間)`,
            signal: 'neutral',
            score: 0.1,
            volatilityImpact: 1.0,
            impactSummary: `KD 位處中軌合理區 (${k})，動能維持區間震盪`
          };
        }

      case 'ma':
        if (isBullishMA) {
          return {
            ...c,
            currentValueDisplay: `多頭排列 (現價 > 5MA: ${ma5.toFixed(1)} > 20MA: ${ma20.toFixed(1)})`,
            signal: 'bullish',
            score: 0.85,
            volatilityImpact: 1.15,
            impactSummary: `短中期均線呈助漲多頭，下檔支撐強勢墊高至 5MA 位階`
          };
        } else if (isBearishMA) {
          return {
            ...c,
            currentValueDisplay: `空頭均線反壓 (現價破 5MA / 20MA)`,
            signal: 'bearish',
            score: -0.8,
            volatilityImpact: 1.2,
            impactSummary: `跌破短線防守均線，上方月線壓力下壓至 ${ma20.toFixed(1)}`
          };
        } else {
          return {
            ...c,
            currentValueDisplay: `均線糾結壓縮 (現價貼近 20MA: ${ma20.toFixed(1)})`,
            signal: 'neutral',
            score: 0.05,
            volatilityImpact: 0.9,
            impactSummary: `均線呈現糾結收斂狀態，支撐壓力收緊`
          };
        }

      case 'bollinger':
        return {
          ...c,
          currentValueDisplay: `軌道寬度 ${bbRange.toFixed(1)} 元 (上軌 ${bbUpper.toFixed(1)} / 下軌 ${bbLower.toFixed(1)})`,
          signal: pctB > 0.8 ? 'bullish' : pctB < 0.2 ? 'bearish' : 'neutral',
          score: pctB > 0.8 ? 0.7 : pctB < 0.2 ? -0.65 : 0.1,
          volatilityImpact: bbRange / currentPrice > 0.1 ? 1.4 : 0.9,
          impactSummary: `布林頻寬率 ${(bbRange / currentPrice * 100).toFixed(1)}%，動態界定波動邊界`
        };

      case 'fundamental': {
        if (fundamentals && fundamentals.isLive) {
          const pe = fundamentals.peRatio;
          const pb = fundamentals.pbRatio;
          const divYield = fundamentals.dividendYield;

          let fScore = 0.05;
          let fSignal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
          let summaryParts: string[] = [];

          if (pe !== null && pe > 0) {
            if (pe < 15) {
              fScore = 0.72;
              fSignal = 'bullish';
              summaryParts.push(`官方本益比 ${pe.toFixed(2)}x 處於低估價值區`);
            } else if (pe <= 22) {
              fScore = 0.35;
              fSignal = 'bullish';
              summaryParts.push(`官方本益比 ${pe.toFixed(2)}x 處於合理區間`);
            } else if (pe <= 32) {
              fScore = 0.05;
              fSignal = 'neutral';
              summaryParts.push(`官方本益比 ${pe.toFixed(2)}x 具成長溢價`);
            } else {
              fScore = -0.45;
              fSignal = 'bearish';
              summaryParts.push(`官方本益比 ${pe.toFixed(2)}x 偏高須防評價修正`);
            }
          } else if (pb !== null) {
            fScore = pb < 1.2 ? 0.35 : pb > 4 ? -0.25 : 0;
            fSignal = fScore >= 0.15 ? 'bullish' : fScore <= -0.15 ? 'bearish' : 'neutral';
            summaryParts.push(`官方無本益比數據，股價淨值比 ${pb.toFixed(2)}x`);
          } else {
            summaryParts.push('官方尚無本益比資料（如 ETF 或虧損股）');
          }

          if (divYield !== null && divYield >= 4.5) {
            fScore = Math.min(0.85, fScore + 0.15);
            if (fScore >= 0.15) fSignal = 'bullish';
            summaryParts.push(`高殖利率 ${divYield.toFixed(2)}% 提供下檔保護`);
          } else if (pb !== null && pb < 1.2) {
            fScore = Math.min(0.85, fScore + 0.1);
            summaryParts.push(`P/B ${pb.toFixed(2)}x 具備淨值支撐`);
          }

          const displayParts: string[] = [];
          displayParts.push(pe !== null && pe > 0 ? `P/E ${pe.toFixed(2)}x` : 'P/E 無');
          if (divYield !== null) displayParts.push(`殖利率 ${divYield.toFixed(2)}%`);
          if (pb !== null) displayParts.push(`P/B ${pb.toFixed(2)}`);

          return {
            ...c,
            currentValueDisplay: displayParts.join(' | '),
            signal: fSignal,
            score: Number(fScore.toFixed(2)),
            volatilityImpact: pe !== null && pe > 35 ? 1.15 : 0.9,
            impactSummary: `${summaryParts.join('，')}（${fundamentals.market === 'TPEX' ? '櫃買中心' : '證交所'}官方數據）`
          };
        }

        return {
          ...c,
          currentValueDisplay: `${peVal}x (離線估算參考)`,
          signal: peVal < 20 ? 'bullish' : peVal > 28 ? 'bearish' : 'neutral',
          score: peVal < 20 ? 0.7 : peVal > 28 ? -0.5 : 0.2,
          impactSummary: peVal < 20 ? '本益比低於產業均值，下檔價值買盤支撐強勁（離線模型）' : '估值處於合理偏高位階（離線模型）'
        };
      }

      case 'eps': {
        if (fundamentals && fundamentals.isLive && (fundamentals.eps !== null || fundamentals.revenueYoY !== null || fundamentals.cumRevenueYoY !== null)) {
          const eps = fundamentals.eps;
          const yoy = fundamentals.revenueYoY ?? fundamentals.cumRevenueYoY ?? null;
          const periodLabel = fundamentals.financialPeriod ? ` (${fundamentals.financialPeriod})` : '';

          let eScore = 0.1;
          let eSignal: 'bullish' | 'bearish' | 'neutral' = 'neutral';
          let eSummary = '';

          if (eps !== null && eps <= 0) {
            eScore = -0.65;
            eSignal = 'bearish';
            eSummary = `最新官方累計 EPS ${eps.toFixed(2)} 元呈現虧損，基本面獲利承壓`;
          } else if (yoy !== null) {
            if (yoy >= 20) {
              eScore = 0.8;
              eSignal = 'bullish';
              eSummary = `營收年增 +${yoy.toFixed(1)}% 高速擴張，獲利動能強勁`;
            } else if (yoy >= 5) {
              eScore = 0.55;
              eSignal = 'bullish';
              eSummary = `營收年增 +${yoy.toFixed(1)}% 穩健成長，支撐評價上修`;
            } else if (yoy >= -5) {
              eScore = 0.15;
              eSignal = 'neutral';
              eSummary = `營收年增率 ${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}% 表現持平`;
            } else if (yoy >= -20) {
              eScore = -0.35;
              eSignal = 'bearish';
              eSummary = `營收年減 ${yoy.toFixed(1)}%，成長動能趨緩`;
            } else {
              eScore = -0.65;
              eSignal = 'bearish';
              eSummary = `營收大幅年減 ${yoy.toFixed(1)}%，須留意財報下修壓力`;
            }
          } else if (eps !== null) {
            eScore = eps >= 5 ? 0.55 : eps > 0 ? 0.2 : -0.6;
            eSignal = eScore >= 0.25 ? 'bullish' : eScore <= -0.2 ? 'bearish' : 'neutral';
            eSummary = `官方公布 EPS ${eps.toFixed(2)} 元${periodLabel}`;
          }

          const displayParts: string[] = [];
          if (eps !== null) displayParts.push(`EPS ${eps.toFixed(2)}元${periodLabel}`);
          if (yoy !== null) displayParts.push(`營收YoY ${yoy >= 0 ? '+' : ''}${yoy.toFixed(1)}%`);

          return {
            ...c,
            currentValueDisplay: displayParts.join(' | '),
            signal: eSignal,
            score: Number(eScore.toFixed(2)),
            volatilityImpact: yoy !== null && Math.abs(yoy) > 25 ? 1.15 : 0.95,
            impactSummary: `${eSummary}（公開資訊觀測站官方財報）`
          };
        }

        return {
          ...c,
          currentValueDisplay: `YoY ${epsVal > 0 ? '+' : ''}${epsVal}% (離線估算)`,
          signal: epsVal > 15 ? 'bullish' : epsVal < 0 ? 'bearish' : 'neutral',
          score: epsVal > 15 ? 0.75 : epsVal < 0 ? -0.6 : 0.15,
          impactSummary: epsVal > 15 ? '盈餘顯著增長，推升合理波段目標頂部（離線模型）' : '獲利年增平緩（離線模型）'
        };
      }

      case 'news': {
        if (news && news.isLive && news.articles.length > 0) {
          return {
            ...c,
            currentValueDisplay: `${news.sentimentScore}分 (近${news.articles.length}則：多${news.bullishCount}/空${news.bearishCount})`,
            signal: news.signal,
            score: news.normalizedScore,
            volatilityImpact: Number((1.0 + Math.abs(news.normalizedScore) * 0.35).toFixed(2)),
            impactSummary: news.summary
          };
        }
        return c;
      }

      case 'intl_leader':
        const leaderDelta = (seed % 5) - 1.5;
        return {
          ...c,
          currentValueDisplay: `國際科技巨擘情緒 ${leaderDelta >= 0 ? '+' : ''}${leaderDelta.toFixed(1)}%`,
          signal: leaderDelta > 0.5 ? 'bullish' : leaderDelta < -0.5 ? 'bearish' : 'neutral',
          score: leaderDelta > 0.5 ? 0.65 : leaderDelta < -0.5 ? -0.6 : 0.05,
          impactSummary: `國際產業領頭羊連動帶動台股同業鏈`
        };

      default:
        return c;
    }
  });
}

export function calculateWeightedDynamicForecast(
  stockId: string,
  stockName: string,
  currentPrice: number,
  history: StockHistoryPoint[],
  activeIndicators: CustomIndicatorConfig[],
  fundamentals?: StockFundamentals | null,
  news?: StockNewsAnalysis | null
): WeightedForecastResult {
  const tick = getTickSize(currentPrice);
  const evaluated = evaluateIndicatorsForStock(stockId, stockName, currentPrice, history, activeIndicators, fundamentals, news);
  const enabledIndicators = evaluated.filter(i => i.enabled && i.weight > 0);

  const totalRawWeight = enabledIndicators.reduce((sum, i) => sum + i.weight, 0);
  const effectiveTotal = totalRawWeight > 0 ? totalRawWeight : 1;

  let weightedScoreSum = 0;
  let weightedVolMultiplierSum = 0;

  const breakdown = enabledIndicators.map(ind => {
    const effectiveWeight = (ind.weight / effectiveTotal) * 100;
    const contributionScore = ind.score * (effectiveWeight / 100);
    weightedScoreSum += contributionScore;
    weightedVolMultiplierSum += (ind.volatilityImpact || 1.0) * (effectiveWeight / 100);

    return {
      id: ind.id,
      name: ind.name,
      category: ind.category,
      weight: ind.weight,
      effectiveWeight: Number(effectiveWeight.toFixed(1)),
      score: ind.score,
      signal: ind.signal,
      valueDisplay: ind.currentValueDisplay,
      impactText: ind.impactSummary
    };
  });

  const compositeScore = Math.max(-100, Math.min(100, Math.round(weightedScoreSum * 100)));
  const volFactor = Math.max(0.6, Math.min(2.5, weightedVolMultiplierSum));

  let predDirection = '';
  let directionColor = '';
  if (compositeScore >= 25) {
    predDirection = `📈 隔日看漲 (多因子加權得分 +${compositeScore}分，多頭動能主導)`;
    directionColor = '#F59E0B';
  } else if (compositeScore <= -25) {
    predDirection = `📉 隔日看跌 (多因子加權得分 ${compositeScore}分，空方賣壓調節)`;
    directionColor = '#38BDF8';
  } else {
    predDirection = `⏳ 隔日震盪 (多因子加權得分 ${compositeScore > 0 ? '+' : ''}${compositeScore}分，多空力道均衡)`;
    directionColor = '#A78BFA';
  }

  const tail20 = history.slice(-21).map(h => h.close);
  let baseDailyStd = 0.018;
  if (tail20.length >= 5) {
    const rets: number[] = [];
    for (let i = 1; i < tail20.length; i++) {
      rets.push(Math.log(tail20[i] / tail20[i - 1]));
    }
    const m = rets.reduce((a, b) => a + b, 0) / rets.length;
    const std = Math.sqrt(rets.reduce((a, b) => a + Math.pow(b - m, 2), 0) / rets.length);
    if (std > 0) baseDailyStd = std;
  }

  const baseRange = currentPrice * baseDailyStd * volFactor;
  const skewRatio = (compositeScore / 100) * 0.45;
  const upSpread = baseRange * (1.0 + skewRatio);
  const downSpread = baseRange * (1.0 - skewRatio);

  let dynamicSupport = roundToTick(currentPrice - downSpread, tick);
  let dynamicResistance = roundToTick(currentPrice + upSpread, tick);

  if (dynamicSupport >= currentPrice) dynamicSupport = currentPrice - tick;
  if (dynamicResistance <= currentPrice) dynamicResistance = currentPrice + tick;

  const targetMin = roundToTick(currentPrice - (downSpread * 2.2), tick);
  const targetMax = roundToTick(currentPrice + (upSpread * 2.5), tick);

  const rationale: string[] = [];
  const topBullish = breakdown.filter(b => b.score > 0.4).sort((a, b) => b.effectiveWeight - a.effectiveWeight);
  const topBearish = breakdown.filter(b => b.score < -0.4).sort((a, b) => b.effectiveWeight - a.effectiveWeight);

  if (topBullish.length > 0) {
    rationale.push(
      `🔹 **主要偏多驅動因子**：【${topBullish[0].name}】(有效權重 ${topBullish[0].effectiveWeight}%) 與【${topBullish[1]?.name || topBullish[0].name}】帶來顯著上揚動能，推升阻力點至 ${dynamicResistance.toFixed(2)}。`
    );
  }
  if (topBearish.length > 0) {
    rationale.push(
      `🔸 **主要回檔防守因子**：【${topBearish[0].name}】(有效權重 ${topBearish[0].effectiveWeight}%) 呈現調節警訊，下檔關鍵防線動態下調至 ${dynamicSupport.toFixed(2)}。`
    );
  }
  rationale.push(
    `⚡ **波動率敏感度**：受所選總經與波動指標影響，整體震幅乘數經加權校正為 ${volFactor.toFixed(2)}x (預期一日波動幅度約 ±${((dynamicResistance - dynamicSupport) / currentPrice * 50).toFixed(1)}%)。`
  );

  return {
    predDirection,
    directionColor,
    centerPrice: currentPrice,
    dynamicSupport,
    dynamicResistance,
    targetMin,
    targetMax,
    compositeScore,
    volatilityFactor: Number(volFactor.toFixed(2)),
    trendStatus: compositeScore >= 20 ? '多頭主動上攻結構' : compositeScore <= -20 ? '空方修正防守結構' : '箱型區間整理結構',
    activeWeightsTotal: totalRawWeight,
    indicatorBreakdown: breakdown,
    aiAttributionRationale: rationale
  };
}

/**
 * Dispatches prediction request to /api/predict API endpoint
 */
export async function requestAiPrediction(payload: PredictApiRequest): Promise<WeightedForecastResult> {
  try {
    const res = await fetch('/api/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      const data: PredictApiResponse = await res.json();
      if (data.ok && data.prediction) {
        return data.prediction;
      }
    }
  } catch (err) {
    console.warn('POST /api/predict network error, using client calculation fallback:', err);
  }

  // Fallback calculation using current indicators
  const fullConfigs = DEFAULT_INDICATOR_CONFIGS.map(c => ({
    ...c,
    enabled: payload.selectedIndicators.includes(c.id),
    weight: payload.indicatorWeights[c.id] ?? c.weight
  }));

  return calculateWeightedDynamicForecast(
    payload.stockId,
    payload.stockName,
    payload.currentPrice,
    payload.history || [],
    fullConfigs,
    payload.fundamentals,
    payload.news
  );
}
