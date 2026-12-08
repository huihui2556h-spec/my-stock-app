import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { ArrowLeft, Search, CheckCircle2, Sparkles, Globe2, Bot, ArrowRight, TrendingUp, TrendingDown, Layers, Sliders, RefreshCw, Compass, Target, Activity, Star } from 'lucide-react';
import { calculateSwingForecast, fetchRealStockData, getTaiwanMarketStatus, fetchDailyTopVolumeStocks, DEFAULT_TOP_VOLUME_STOCKS, TopVolumeStock } from '../services/stockService';
import { autoSavePrediction } from '../services/historyStorage';
import { isStockInWatchlist, toggleWatchlist, subscribeWatchlist, getWatchlist } from '../services/watchlistService';
import { WatchlistItem } from '../types';
import {
  EXACT_INDICATOR_KEYS,
  EXACT_INDICATOR_NAMES,
  INDICATOR_PRESETS,
  getPresetPackById,
  allocateWeightOnAdd,
  calculateWeightedDynamicForecast,
  evaluateIndicatorsForStock,
  normalizeWeights,
  requestAiPrediction
} from '../services/indicatorEngine';
import { IndicatorSelector } from './IndicatorSelector';
import { BollingerWaveChart } from './BollingerWaveChart';
import { RealFundamentalsNewsPanel } from './RealFundamentalsNewsPanel';
import { CustomIndicatorConfig, StandardIndicatorKey, StockHistoryPoint, StockQuote, WeightedForecastResult } from '../types';

interface ForecastViewProps {
  initialStockId?: string;
  onBack: () => void;
  onNavigateToBacktest: () => void;
}

export const ForecastView: React.FC<ForecastViewProps> = ({
  initialStockId = '2330',
  onBack,
  onNavigateToBacktest
}) => {
  const [stockInput, setStockInput] = useState(initialStockId);
  const [activeStockId, setActiveStockId] = useState(initialStockId);
  const [history, setHistory] = useState<StockHistoryPoint[]>([]);
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [sourceName, setSourceName] = useState<string>('奇摩股市');
  const [autoSaveStatus, setAutoSaveStatus] = useState<string | null>(null);
  const [topVolumeStocks, setTopVolumeStocks] = useState<TopVolumeStock[]>(DEFAULT_TOP_VOLUME_STOCKS);

  useEffect(() => {
    fetchDailyTopVolumeStocks().then(res => {
      if (res.topEquities && res.topEquities.length > 0) {
        setTopVolumeStocks(res.topEquities.slice(0, 5));
      }
    });
  }, []);
  const [isLoading, setIsLoading] = useState(false);
  const [isPredicting, setIsPredicting] = useState(false);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(getWatchlist());
  const inWatchlist = useMemo(() => isStockInWatchlist(activeStockId), [activeStockId, watchlist]);

  // Subscribe to watchlist updates
  useEffect(() => {
    setWatchlist(getWatchlist());
    const unsub = subscribeWatchlist(updated => {
      setWatchlist(updated);
    });
    return unsub;
  }, []);

  // Prevent duplicate background writes
  const lastSavedSignatureRef = useRef<string>('');

  // User's Multi-Selected Indicators & Weights in Component State
  // Default to AI Balanced Preset (4 core indicators at 25% each = 100%)
  const [selectedIndicators, setSelectedIndicators] = useState<StandardIndicatorKey[]>([
    'fundamental',
    'eps',
    'ma',
    'news'
  ]);

  const [indicatorWeights, setIndicatorWeights] = useState<Record<StandardIndicatorKey, number>>({
    fundamental: 25,
    eps: 25,
    ma: 25,
    news: 25,
    intl_leader: 0,
    oil: 0,
    treasury: 0,
    vix: 0,
    bollinger: 0,
    kd: 0
  });

  const [isAutoNormalize, setIsAutoNormalize] = useState(false);
  const [apiForecastResult, setApiForecastResult] = useState<WeightedForecastResult | null>(null);

  // Load stock quote and chart data
  const loadStockData = async (id: string) => {
    setAutoSaveStatus(null);
    setIsLoading(true);
    try {
      const result = await fetchRealStockData(id);
      setQuote(result.quote);
      setHistory(result.history || []);
      setSourceName(result.source);
    } catch (err) {
      console.error('Failed to load Yahoo Taiwan stock data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStockData(activeStockId);
  }, [activeStockId]);

  const currPrice = quote ? quote.currentPrice : (history[history.length - 1]?.close || 100);
  const prevClose = quote ? quote.prevClose : (history[history.length - 2]?.close || currPrice);
  const priceDiff = quote ? quote.priceDiff : (currPrice - prevClose);
  const activeColor = priceDiff >= 0 ? '#EF4444' : '#10B981';

  // 1. Synchronously computed classic Elliott Wave Swing target (未來波段艙門)
  // Ensures "波段艙門" is ALWAYS available and NEVER blank or failing to open!
  const swingForecast = useMemo(() => {
    return calculateSwingForecast(history, activeStockId);
  }, [history, activeStockId]);

  // 2. Synchronous local multi-factor forecast (as immediate baseline)
  const localWeightedForecast = useMemo(() => {
    const evaluated = evaluateIndicatorsForStock(
      activeStockId,
      quote?.name || activeStockId,
      currPrice,
      history,
      selectedIndicators.map(k => ({
        id: k,
        name: EXACT_INDICATOR_NAMES[k],
        category: 'technical',
        categoryName: '技術面',
        description: '',
        enabled: true,
        weight: indicatorWeights[k] ?? 10,
        currentValueDisplay: '',
        signal: 'neutral',
        score: 0.5,
        volatilityImpact: 1.0,
        impactSummary: ''
      })),
      quote?.fundamentals,
      quote?.news
    );

    return calculateWeightedDynamicForecast(
      activeStockId,
      quote?.name || activeStockId,
      currPrice,
      history,
      evaluated,
      quote?.fundamentals,
      quote?.news
    );
  }, [activeStockId, quote?.name, quote?.fundamentals, quote?.news, currPrice, history, selectedIndicators, indicatorWeights]);

  // Active forecast display (prefers API result, seamlessly falls back to synchronous local calculation)
  const activeForecast = apiForecastResult || localWeightedForecast;

  // Run AI prediction API whenever stock, selected indicators or weights change
  useEffect(() => {
    const currP = quote ? quote.currentPrice : (history[history.length - 1]?.close || 100);
    const sName = quote?.name || activeStockId;
    if (currP <= 0 || history.length === 0) return;

    let isMounted = true;
    const saveKey = `${activeStockId}_${currP}_${selectedIndicators.sort().join(',')}_${JSON.stringify(indicatorWeights)}`;

    const executePrediction = async () => {
      setIsPredicting(true);
      try {
        const result = await requestAiPrediction({
          stockId: activeStockId,
          stockName: sName,
          currentPrice: currP,
          selectedIndicators,
          indicatorWeights,
          history,
          fundamentals: quote?.fundamentals,
          news: quote?.news
        });

        if (!isMounted) return;
        setApiForecastResult(result);

        // Save only if parameters actually changed to prevent loop
        if (lastSavedSignatureRef.current !== saveKey) {
          lastSavedSignatureRef.current = saveKey;

          const { dateStr } = getTaiwanMarketStatus();
          const fullStockName = quote?.name ? `${quote.name}(${quote.symbol}) 走勢圖` : `台股(${activeStockId}.TW) 走勢圖`;

          await autoSavePrediction({
            prediction_date: dateStr,
            stock_id: activeStockId,
            stock_name: fullStockName,
            base_price: Number(currP.toFixed(2)),
            pred_direction: result.predDirection,
            pred_next_low: result.dynamicSupport,
            pred_next_high: result.dynamicResistance
          });

          if (isMounted) {
            setAutoSaveStatus(`已自動記錄：支撐 ${result.dynamicSupport.toFixed(2)} / 壓力 ${result.dynamicResistance.toFixed(2)} (波段目標 ${swingForecast.finalTargetMin.toFixed(2)}~${swingForecast.finalTargetMax.toFixed(2)})`);
          }
        }
      } catch (err) {
        console.error('Prediction API error:', err);
      } finally {
        if (isMounted) {
          setIsPredicting(false);
        }
      }
    };

    executePrediction();

    return () => {
      isMounted = false;
    };
  }, [activeStockId, quote?.name, quote?.currentPrice, quote?.fundamentals, quote?.news, history.length, selectedIndicators, indicatorWeights]);

  // Indicator Handlers
  // Indicator Handlers
  const handleToggleIndicator = (key: StandardIndicatorKey) => {
    setSelectedIndicators(prev => {
      const isCurrentlySelected = prev.includes(key);
      if (isCurrentlySelected) {
        // Prevent deselecting last indicator
        if (prev.length <= 1) return prev;
        const remaining = prev.filter(k => k !== key);
        setIndicatorWeights(oldWeights => {
          const updated = { ...oldWeights, [key]: 0 };
          if (isAutoNormalize) {
            return normalizeWeights(remaining, updated);
          }
          return updated;
        });
        return remaining;
      } else {
        const nextSelected = [...prev, key];
        setIndicatorWeights(oldWeights => {
          return allocateWeightOnAdd(key, nextSelected, oldWeights);
        });
        return nextSelected;
      }
    });
  };

  const handleWeightChange = (key: StandardIndicatorKey, weight: number) => {
    setIndicatorWeights(prev => {
      // 權重上限防爆演算法：拖曳不可超過 100% - 其餘指標權重總和
      const otherSum = selectedIndicators
        .filter(k => k !== key)
        .reduce((sum, k) => sum + Math.max(0, prev[k] || 0), 0);
      const maxAllowed = Math.max(1, 100 - otherSum);
      const clamped = Math.min(Math.max(1, weight), maxAllowed);

      const next = { ...prev, [key]: clamped };
      if (isAutoNormalize) {
        return normalizeWeights(selectedIndicators, next);
      }
      return next;
    });
  };

  const handleNormalizeWeights = () => {
    setIndicatorWeights(prev => normalizeWeights(selectedIndicators, prev));
  };

  const handleSelectAll = () => {
    setSelectedIndicators([...EXACT_INDICATOR_KEYS]);
    // 10 項全選時，等比分配 10% (總和 100%)
    const equalWeights: Record<StandardIndicatorKey, number> = {
      fundamental: 10,
      eps: 10,
      news: 10,
      intl_leader: 10,
      oil: 10,
      treasury: 10,
      vix: 10,
      ma: 10,
      bollinger: 10,
      kd: 10
    };
    setIndicatorWeights(equalWeights);
  };

  /**
   * 套用 PresetPacks 預設組合演算法
   * 1. 自動勾選對應指標並取消其餘勾選
   * 2. 套用預設最佳化權重
   * 3. 立即觸發權重歸一化演算法 (normalizeWeights)，確保總和剛好 100%
   */
  const handleApplyPresetPack = useCallback((packIdOrKey: string) => {
    const pack = getPresetPackById(packIdOrKey);
    if (!pack) return;

    // 1. 自動勾選對應指標，其餘指標取消勾選
    setSelectedIndicators([...pack.selectedIndicators]);

    // 2. 套用預設權重並觸發權重歸一化演算法
    const normalized = normalizeWeights(pack.selectedIndicators, pack.weights);
    setIndicatorWeights(normalized);
  }, []);

  const handleClearAll = () => {
    // 重設為「AI 均衡配置」（精簡版 4項，總和 100%）
    handleApplyPresetPack('ai_balanced');
  };

  const handleApplyPreset = (presetId: string) => {
    handleApplyPresetPack(presetId);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (stockInput.trim()) {
      setActiveStockId(stockInput.trim());
    }
  };

  const presetStocks = ['2330', '2454', '2317', '2382', '3231', '3017', '2409', '2408', '4977', '6147', '5483', '8358'];

  return (
    <div className="space-y-6 py-2">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold border border-slate-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>⬅️ 返回首頁</span>
        </button>

        <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
          🔮 隔日方向預估 與 未來波段艙門 (多因子加權)
        </h1>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium">
            <Globe2 className="w-3.5 h-3.5" />
            <span>奇摩股市 即時行情</span>
          </div>
          <button
            onClick={onNavigateToBacktest}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600/20 hover:bg-orange-600/30 text-xs text-orange-300 font-semibold border border-orange-500/30 transition-colors"
          >
            <span>查看回測看板</span>
          </button>
        </div>
      </div>

      {/* Stock Input Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={stockInput}
              onChange={e => setStockInput(e.target.value)}
              placeholder="請輸入股票代碼（如：2330, 2454, 2317, 2408, 4977, 6147, 5483）"
              className="w-full pl-11 pr-4 py-3 bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl text-white font-mono placeholder:text-slate-500 focus:outline-none transition-colors"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-indigo-600/20"
          >
            <Sparkles className="w-4 h-4" />
            <span>連線奇摩行情並加權演算</span>
          </button>
        </form>

        {/* Watchlist Quick Selection */}
        {watchlist.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-800 text-xs">
            <span className="text-amber-400 font-bold flex items-center gap-1">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              <span>我的自選股：</span>
            </span>
            {watchlist.map(item => (
              <button
                key={item.stockId}
                onClick={() => {
                  setStockInput(item.stockId);
                  setActiveStockId(item.stockId);
                }}
                className={`px-2.5 py-1 rounded-lg font-mono transition-colors flex items-center gap-1 ${
                  activeStockId === item.stockId
                    ? 'bg-amber-600 text-white font-bold ring-1 ring-amber-300'
                    : 'bg-slate-800/80 hover:bg-slate-700 text-amber-200 border border-amber-500/20'
                }`}
              >
                <span>{item.stockId} {item.name}</span>
              </button>
            ))}
          </div>
        )}

        {/* Top 5 Volume Stocks */}
        <div className="flex flex-wrap items-center gap-2 mt-2 pt-2 border-t border-slate-800/60 text-xs text-slate-400">
          <span className="text-amber-400 font-bold flex items-center gap-1">
            <span>🔥 每日交易量大前五名：</span>
          </span>
          {topVolumeStocks.map(stock => (
            <button
              key={stock.id}
              onClick={() => {
                setStockInput(stock.id);
                setActiveStockId(stock.id);
              }}
              title={`每日成交量：${stock.volumeStr}`}
              className={`px-2.5 py-1 rounded-lg font-mono text-xs transition-colors flex items-center gap-1 cursor-pointer ${
                activeStockId === stock.id
                  ? 'bg-amber-600 text-white font-bold ring-1 ring-amber-300'
                  : 'bg-slate-800 hover:bg-amber-600/20 text-slate-200 border border-slate-700/80 hover:border-amber-500/30'
              }`}
            >
              <span className="font-bold">{stock.id} {stock.name}</span>
              <span className="text-[10px] text-amber-300 font-mono bg-amber-500/20 px-1 rounded">
                {stock.volumeStr}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Today Close Header Card */}
      <div
        className="rounded-2xl p-5 sm:p-6 shadow-xl relative overflow-hidden"
        style={{
          background: '#1E293B',
          borderLeft: `10px solid ${activeColor}`
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-white text-lg sm:text-xl font-bold flex flex-wrap items-baseline gap-2">
              <span>{quote?.name || `台股`} ({quote?.symbol || `${activeStockId}.TW`}) 今日真實行情：</span>
              <span className="text-3xl font-mono font-black" style={{ color: activeColor }}>
                {isLoading ? '載入中...' : currPrice.toFixed(2)}
              </span>
              <span className="text-base font-mono font-semibold" style={{ color: activeColor }}>
                ({priceDiff >= 0 ? '▲' : '▼'}{Math.abs(priceDiff).toFixed(2)})
              </span>
            </h2>

            <button
              type="button"
              onClick={() => {
                const res = toggleWatchlist(activeStockId, quote?.name);
                setWatchlist(res.list);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors border ${
                inWatchlist
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                  : 'bg-slate-800/80 text-slate-400 hover:text-white border-slate-700 hover:border-amber-500/40'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${inWatchlist ? 'fill-amber-400 text-amber-400' : ''}`} />
              <span>{inWatchlist ? '已在自選股' : '加入自選'}</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            {isPredicting && (
              <span className="text-xs text-amber-400 animate-pulse font-mono flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin" />
                <span>AI API 即時運算中...</span>
              </span>
            )}
            <span className={`text-xs font-mono px-2.5 py-1 rounded border flex items-center gap-1.5 ${
              sourceName.includes('離線')
                ? 'text-amber-400 bg-amber-950/40 border-amber-500/30'
                : 'text-emerald-400 bg-slate-900/80 border-slate-800'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${sourceName.includes('離線') ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'}`} />
              <span>數據來源：{sourceName}</span>
            </span>
            {sourceName.includes('離線') && (
              <button
                type="button"
                onClick={() => loadStockData(activeStockId)}
                className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold border border-amber-500/40 flex items-center gap-1 transition-colors cursor-pointer"
                title="重新連線即時行情"
              >
                <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
                <span>重試連線</span>
              </button>
            )}
          </div>
        </div>
      </div>



      {/* PROMINENT MULTI-SELECT INDICATOR BLOCK */}
      <IndicatorSelector
        selectedIndicators={selectedIndicators}
        weights={indicatorWeights}
        onToggleIndicator={handleToggleIndicator}
        onWeightChange={handleWeightChange}
        onSelectAll={handleSelectAll}
        onClearAll={handleClearAll}
        onApplyPreset={handleApplyPreset}
        onNormalizeWeights={handleNormalizeWeights}
        isAutoNormalize={isAutoNormalize}
        onToggleAutoNormalize={setIsAutoNormalize}
      />

      {/* SECTION 1: SHORT-TERM TACTICS (短線戰術：隔日預測方向與合理觸及區間) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            ⚡ 短線戰術：隔日預測方向與動態支撐壓力位
          </h3>
          <span className="text-xs font-mono text-slate-400 bg-slate-900 px-3 py-1 rounded-lg border border-slate-800">
            震幅係數: <strong className="text-amber-400">{activeForecast.volatilityFactor}x</strong>
          </span>
        </div>

        {/* AI Direction Box with Composite Score */}
        <div
          className="p-5 sm:p-6 rounded-2xl shadow-xl transition-all"
          style={{
            background: '#0F172A',
            border: `1.5px solid ${activeForecast.directionColor}`
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-bold text-slate-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>AI 多因子綜合決策方向（已勾選 {selectedIndicators.length} 項指標傳遞至後端）</span>
            </span>
            <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
              activeForecast.compositeScore > 0 ? 'bg-amber-500/20 text-amber-300' : 'bg-sky-500/20 text-sky-300'
            }`}>
              加權得分: {activeForecast.compositeScore > 0 ? '+' : ''}{activeForecast.compositeScore} 分
            </span>
          </div>

          <div
            className="text-xl sm:text-2xl font-extrabold mt-2 tracking-tight"
            style={{ color: activeForecast.directionColor }}
          >
            {activeForecast.predDirection}
          </div>
        </div>

        {/* Two Columns: DYNAMIC SUPPORT & DYNAMIC RESISTANCE */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Dynamic Resistance */}
          <div
            className="p-6 rounded-2xl text-center shadow-xl border-t-4"
            style={{
              background: '#111827',
              borderTopColor: '#EF4444'
            }}
          >
            <div className="text-xs sm:text-sm font-bold text-red-300 flex items-center justify-center gap-1.5">
              <TrendingUp className="w-4 h-4" />
              <span>📈 隔日預估【合理最高】上檔阻力點</span>
            </div>
            <div className="text-4xl sm:text-5xl font-black font-mono my-2 text-red-400">
              {activeForecast.dynamicResistance.toFixed(2)}
            </div>
            <div className="text-xs text-slate-400">
              由所選動能、估值與國際龍頭指標加權上推之合理壓力極限
            </div>
          </div>

          {/* Dynamic Support */}
          <div
            className="p-6 rounded-2xl text-center shadow-xl border-t-4"
            style={{
              background: '#111827',
              borderTopColor: '#10B981'
            }}
          >
            <div className="text-xs sm:text-sm font-bold text-emerald-300 flex items-center justify-center gap-1.5">
              <TrendingDown className="w-4 h-4" />
              <span>📉 隔日預估【合理最低】下檔支撐點</span>
            </div>
            <div className="text-4xl sm:text-5xl font-black font-mono my-2 text-emerald-400">
              {activeForecast.dynamicSupport.toFixed(2)}
            </div>
            <div className="text-xs text-slate-400">
              由均線排列、本益比安全邊際與 VIX 恐慌指標加權界定之強固支撐
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 2: FUTURE SWING WAVE HATCH (未來波段艙門：中長線波段推算目標滿足區間) */}
      {/* ALWAYS OPEN AND FULLY RENDERED */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Compass className="w-5 h-5 text-amber-400" />
            <span>🎯 中長線戰術：未來波段艙門（目標滿足區間）</span>
          </h3>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">
            黃金分割 ＆ 艾略特波浪擴展模型
          </span>
        </div>

        {/* Hero Wave Target Card */}
        <div
          className="rounded-2xl p-6 sm:p-7 text-white shadow-2xl relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 100%)'
          }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="text-xs sm:text-sm font-bold text-blue-200 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-amber-400" />
                <span>🎯 中線未來滿足點估算範圍 (Wave Target Range)</span>
              </div>
              <div className="text-4xl sm:text-5xl font-black font-mono my-2 text-amber-400 flex flex-wrap items-baseline gap-2">
                <span>{swingForecast.finalTargetMin.toFixed(2)}</span>
                <span className="text-xl sm:text-2xl font-light text-blue-300">至</span>
                <span>{swingForecast.finalTargetMax.toFixed(2)}</span>
                <span className="text-sm font-normal text-slate-300 ml-1">元</span>
              </div>
              <div className="text-xs sm:text-sm text-slate-200 pt-1">
                📈 趨勢大結構：<strong>{swingForecast.trendStatus}</strong>
              </div>
            </div>

            {/* Wave Structural Details */}
            <div className="bg-slate-950/70 p-4 rounded-xl border border-blue-500/20 space-y-2 text-xs font-mono shrink-0">
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400">100日波段築底點：</span>
                <span className="text-emerald-400 font-bold">
                  ▲ {swingForecast.waveLow.toFixed(2)} 元
                  {swingForecast.waveLowDate && <span className="text-slate-500 ml-1">({swingForecast.waveLowDate})</span>}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400">100日波段最高點：</span>
                <span className="text-red-400 font-bold">
                  ▼ {swingForecast.waveHigh.toFixed(2)} 元
                  {swingForecast.waveHighDate && <span className="text-slate-500 ml-1">({swingForecast.waveHighDate})</span>}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-800">
                <span className="text-slate-400">波段高低落差：</span>
                <span className="text-amber-400 font-bold">
                  {(swingForecast.waveHigh - swingForecast.waveLow).toFixed(2)} 元
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Multi-Factor Attribution Diagnostic Breakdown */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            <h3 className="text-base font-bold text-white">
              指標影響權重分佈與歸因診斷
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            傳遞至 API 權重比例總和: {selectedIndicators.reduce((s, k) => s + (indicatorWeights[k] ?? 10), 0)}%
          </span>
        </div>

        {/* AI Rationale Quotes */}
        <div className="space-y-2">
          {(activeForecast.aiAttributionRationale || []).map((text, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300 leading-relaxed"
            >
              {text.split(/(\*\*.*?\*\*)/g).map((part, pIdx) =>
                part.startsWith('**') && part.endsWith('**') ? (
                  <strong key={pIdx} className="text-white">
                    {part.slice(2, -2)}
                  </strong>
                ) : (
                  <React.Fragment key={pIdx}>{part}</React.Fragment>
                )
              )}
            </div>
          ))}
        </div>

        {/* Breakdown Contribution Tags */}
        <div className="pt-2 space-y-2">
          <div className="text-xs font-semibold text-slate-400">
            各指標實際有效影響力與信號方向：
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {(activeForecast.indicatorBreakdown || []).map(item => {
              const isUp = item.signal === 'bullish';
              const isDown = item.signal === 'bearish';
              const displayName = EXACT_INDICATOR_NAMES[item.id] || item.name;

              return (
                <div
                  key={item.id}
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="font-bold text-slate-200 truncate flex items-center gap-1.5">
                      <span>{displayName}</span>
                      <span className="text-[10px] text-amber-400 font-mono">({item.effectiveWeight}%)</span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {item.impactText}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      isUp ? 'text-red-400 bg-red-500/10' : isDown ? 'text-emerald-400 bg-emerald-500/10' : 'text-slate-400 bg-slate-800'
                    }`}>
                      {isUp ? '推升壓力' : isDown ? '下探支撐' : '中性平衡'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Real Official Financials, P/E & Live Stock News */}
      <RealFundamentalsNewsPanel
        fundamentals={quote?.fundamentals}
        news={quote?.news}
        stockName={quote?.name || activeStockId}
        isLoading={isLoading}
      />

      {/* Automatic Recording Confirmation Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-indigo-500/40 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <Bot className="w-5 h-5 text-indigo-400" />
              <h3 className="text-sm sm:text-base font-bold text-white">
                🤖 AI 全自動紀律存檔已同步
              </h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              系統已自動將您勾選的 {selectedIndicators.length} 項指標所演算出的動態支撐（<strong className="text-emerald-400 font-mono">{activeForecast.dynamicSupport.toFixed(2)}</strong> 元）與壓力（<strong className="text-red-400 font-mono">{activeForecast.dynamicResistance.toFixed(2)}</strong> 元）寫入回測中心，次日收盤自動比對開獎。
            </p>
            {autoSaveStatus && (
              <div className="text-[11px] font-mono text-emerald-400 flex items-center gap-1.5 pt-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{autoSaveStatus}</span>
              </div>
            )}
          </div>

          <button
            onClick={onNavigateToBacktest}
            className="self-start sm:self-center shrink-0 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all hover:scale-105"
          >
            <span>檢視回測清單</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Chart Section - Bollinger Bands & Elliott Wave Orbit Track */}
      <BollingerWaveChart
        data={history}
        stockName={quote?.name || `台股 ${activeStockId}`}
        stockId={activeStockId}
        waveLow={swingForecast.waveLow}
        waveHigh={swingForecast.waveHigh}
        waveLowDate={swingForecast.waveLowDate}
        waveHighDate={swingForecast.waveHighDate}
      />
    </div>
  );
};
