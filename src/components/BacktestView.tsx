import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Download, Search, CheckCircle2, XCircle, Sparkles, Filter, BarChart2, RefreshCw, Sliders, Calendar, TrendingUp, TrendingDown, Award, Zap, ChevronDown, ChevronUp, Layers, Star } from 'lucide-react';
import { DynamicBacktestDayResult, DynamicBacktestSummary, StandardIndicatorKey, StockHistoryPoint, StockQuote, WatchlistItem } from '../types';
import { fetchRealStockData, getTaiwanMarketStatus, fetchDailyTopVolumeStocks, DEFAULT_TOP_VOLUME_STOCKS, TopVolumeStock } from '../services/stockService';
import { runDynamicStrategyBacktest } from '../services/historyStorage';
import { getWatchlist, subscribeWatchlist } from '../services/watchlistService';
import {
  EXACT_INDICATOR_KEYS,
  EXACT_INDICATOR_NAMES,
  INDICATOR_PRESETS,
  allocateWeightOnAdd,
  normalizeWeights
} from '../services/indicatorEngine';
import { IndicatorSelector } from './IndicatorSelector';
import { PredictionPerformanceChart } from './PredictionPerformanceChart';

interface BacktestViewProps {
  onBack: () => void;
  initialStockId?: string;
}

export const BacktestView: React.FC<BacktestViewProps> = ({ onBack, initialStockId = '2330' }) => {
  const [activeTab, setActiveTab] = useState<'performance' | 'strategy'>('performance');
  const [stockInput, setStockInput] = useState(initialStockId);
  const [activeStockId, setActiveStockId] = useState(initialStockId);
  const [history, setHistory] = useState<StockHistoryPoint[]>([]);
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(getWatchlist());
  const [topVolumeStocks, setTopVolumeStocks] = useState<TopVolumeStock[]>(DEFAULT_TOP_VOLUME_STOCKS);

  useEffect(() => {
    fetchDailyTopVolumeStocks().then(res => {
      if (res.topEquities && res.topEquities.length > 0) {
        setTopVolumeStocks(res.topEquities.slice(0, 5));
      }
    });
  }, []);

  useEffect(() => {
    setWatchlist(getWatchlist());
    const unsub = subscribeWatchlist(updated => {
      setWatchlist(updated);
    });
    return unsub;
  }, []);

  // Lookback Days (使用者可自選回測天數：5, 10, 20, 30, 60, 90, 100 天或自訂)
  const [lookbackDays, setLookbackDays] = useState<number>(20);

  // Indicators & Weights (使用者自選指標與權重，不同人不同勝率)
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

  const [showIndicatorPanel, setShowIndicatorPanel] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'hit' | 'miss'>('all');
  const [tableSearch, setTableSearch] = useState('');

  // Fetch real market history for the selected stock
  useEffect(() => {
    let isCancelled = false;

    const loadData = async () => {
      setIsLoading(true);
      try {
        const result = await fetchRealStockData(activeStockId);
        if (!isCancelled) {
          setQuote(result.quote);
          setHistory(result.history || []);
        }
      } catch (err) {
        console.error('Failed to fetch stock history for backtest:', err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [activeStockId]);

  // Dynamically compute the backtest results and win rate based on user's exact selections
  const backtestData = useMemo(() => {
    return runDynamicStrategyBacktest({
      stockId: activeStockId,
      stockName: quote?.name || activeStockId,
      history,
      selectedIndicators,
      indicatorWeights,
      lookbackDays,
      fundamentals: quote?.fundamentals,
      news: quote?.news
    });
  }, [activeStockId, quote?.name, quote?.fundamentals, quote?.news, history, selectedIndicators, indicatorWeights, lookbackDays]);

  const { results, summary } = backtestData;

  // Filter day-by-day table results
  const filteredResults = useMemo(() => {
    return results.filter(r => {
      const matchSearch =
        r.date.includes(tableSearch) ||
        r.nextDate.includes(tableSearch) ||
        r.predDirection.includes(tableSearch) ||
        r.actualDirection.includes(tableSearch);

      if (statusFilter === 'hit') return matchSearch && r.isHit === 'Hit (成功)';
      if (statusFilter === 'miss') return matchSearch && r.isHit === 'Miss (未命中)';
      return matchSearch;
    });
  }, [results, tableSearch, statusFilter]);

  // Handlers for Indicators
  const handleToggleIndicator = (key: StandardIndicatorKey) => {
    setSelectedIndicators(prev => {
      if (prev.includes(key)) {
        if (prev.length <= 1) return prev;
        const remaining = prev.filter(k => k !== key);
        setIndicatorWeights(oldWeights => {
          return { ...oldWeights, [key]: 0 };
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

      return { ...prev, [key]: clamped };
    });
  };

  const handleNormalizeWeights = () => {
    setIndicatorWeights(prev => normalizeWeights(selectedIndicators, prev));
  };

  const handleSelectAll = () => {
    setSelectedIndicators([...EXACT_INDICATOR_KEYS]);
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

  const handleClearAll = () => {
    handleApplyPreset('preset_balanced');
  };

  const handleApplyPreset = (presetId: string) => {
    const preset = INDICATOR_PRESETS.find(p => p.id === presetId);
    if (!preset) return;

    setSelectedIndicators([...preset.selectedKeys]);
    setIndicatorWeights({ ...preset.weights });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (stockInput.trim()) {
      setActiveStockId(stockInput.trim());
    }
  };

  const handleExportCsv = () => {
    if (results.length === 0) return;

    const headers = [
      '預測日期',
      '開獎日期',
      '基準收盤價',
      'AI預測方向',
      '動態支撐',
      '動態阻力',
      '次日實際低點',
      '次日實際高點',
      '次日實際收盤',
      '實際方向',
      '方向吻合',
      '高低點包絡',
      '回測開獎判定',
      '模擬損益率(%)'
    ];

    const rows = results.map(r => [
      r.date,
      r.nextDate,
      r.basePrice,
      `"${r.predDirection}"`,
      r.predSupport,
      r.predResistance,
      r.actualLow,
      r.actualHigh,
      r.actualClose,
      r.actualDirection,
      r.directionMatch ? '是' : '否',
      r.rangeHit ? '是' : '否',
      r.isHit,
      `${r.simulatedReturnPct}%`
    ].join(','));

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const { dateStr } = getTaiwanMarketStatus();
    link.href = url;
    link.setAttribute('download', `${activeStockId}_${summary.lookbackDays}日策略回測報告_${dateStr.replace(/-/g, '')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const lookbackPresets = [
    { label: '5 天 (短沖測試)', value: 5 },
    { label: '10 天 (2週實戰)', value: 10 },
    { label: '20 天 (月線週期)', value: 20 },
    { label: '30 天 (1個月)', value: 30 },
    { label: '60 天 (季線長線)', value: 60 },
    { label: '90 天 (近1季半)', value: 90 },
    { label: '100 天 (全週期)', value: 100 },
  ];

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

        <div>
          <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
            <span>📊</span>
            <span>多因子策略歷史勝率回測中心</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            勝率依照您勾選的指標權重組合動態演算，並可自選回測歷史天數驗證實戰準確度
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            disabled={results.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-xs text-emerald-300 font-semibold border border-emerald-500/30 transition-colors disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>匯出本策略回測 CSV</span>
          </button>
        </div>
      </div>

      {/* View Mode Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 p-1.5 bg-slate-900 border border-slate-800 rounded-2xl gap-2 shadow-lg">
        <button
          type="button"
          onClick={() => setActiveTab('performance')}
          className={`py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all ${
            activeTab === 'performance'
              ? 'bg-gradient-to-r from-amber-600 via-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-950/40 ring-1 ring-white/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          <div className="text-left">
            <div className="font-extrabold flex items-center gap-1.5">
              <span>🔮 歷史預測績效分析</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-mono border border-amber-500/30">
                AI得分 vs 實際開收盤走勢
              </span>
            </div>
            <div className="text-[10px] font-normal opacity-80 hidden sm:block mt-0.5">
              讀取 prediction_history.csv，分析過去預測之 AI 得分與隔日開/收盤價相關性與準確度
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('strategy')}
          className={`py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all ${
            activeTab === 'strategy'
              ? 'bg-gradient-to-r from-orange-600 via-rose-600 to-purple-600 text-white shadow-lg shadow-orange-950/40 ring-1 ring-white/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <BarChart2 className="w-4 h-4 text-orange-300 shrink-0" />
          <div className="text-left">
            <div className="font-extrabold flex items-center gap-1.5">
              <span>📊 多因子策略動態回測</span>
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-orange-500/20 text-orange-300 font-mono border border-orange-500/30">
                自選指標 5~100天實戰
              </span>
            </div>
            <div className="text-[10px] font-normal opacity-80 hidden sm:block mt-0.5">
              自選 10 項指標權重配比與回測天數，驗證模型在台股歷史的命中率與日模擬損益
            </div>
          </div>
        </button>
      </div>

      {/* Mode 1: Historical Prediction Performance Analysis */}
      {activeTab === 'performance' && (
        <PredictionPerformanceChart
          onSelectStock={(stockId) => {
            setActiveStockId(stockId);
            setStockInput(stockId);
            setActiveTab('strategy');
          }}
        />
      )}

      {/* Mode 2: Multi-Factor Strategy Dynamic Backtesting */}
      {activeTab === 'strategy' && (
        <div className="space-y-6">
          {/* Controller Block 1: Stock Input & Lookback Days */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
          {/* Watchlist Analysis Selector Menu Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
            <div className="flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <Star className="w-4 h-4 fill-amber-400" />
              </span>
              <div>
                <span className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                  <span>⭐ 自選股分析選單</span>
                  <span className="text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded-full">
                    {watchlist.length} 檔
                  </span>
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  已同步自首頁自選名單，下拉或點選即可快速切換策略回測
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto sm:min-w-[280px]">
              <select
                value={watchlist.some(w => w.stockId === activeStockId) ? activeStockId : ''}
                onChange={e => {
                  if (e.target.value) {
                    setStockInput(e.target.value);
                    setActiveStockId(e.target.value);
                  }
                }}
                className="w-full bg-slate-900 border border-slate-700 focus:border-amber-500 rounded-xl px-3 py-1.5 text-white font-mono text-xs focus:outline-none"
              >
                <option value="">
                  {watchlist.length > 0 ? '── 選擇自選股快速載入分析 ──' : '（目前自選名單為空，請由首頁加入）'}
                </option>
                {watchlist.map(item => (
                  <option key={`bt-wl-${item.stockId}`} value={item.stockId}>
                    ⭐ {item.stockId} {item.name} ({item.sector})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Stock Search Form */}
            <form onSubmit={handleSearchSubmit} className="flex-1 flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={stockInput}
                  onChange={e => setStockInput(e.target.value)}
                  placeholder="輸入股票代碼（如：2330, 2454, 2317）"
                  className="w-full pl-9 pr-3 py-2 bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl text-white text-sm font-mono placeholder:text-slate-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>載入標的歷史</span>
              </button>
            </form>

            {/* Quick stock chips */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
              {watchlist.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-amber-400 font-bold flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400" />
                    <span>自選股：</span>
                  </span>
                  {watchlist.map(item => (
                    <button
                      key={item.stockId}
                      onClick={() => {
                        setStockInput(item.stockId);
                        setActiveStockId(item.stockId);
                      }}
                      className={`px-2 py-0.5 rounded font-mono text-xs transition-colors flex items-center gap-1 ${
                        activeStockId === item.stockId
                          ? 'bg-amber-600 text-white font-bold ring-1 ring-amber-300'
                          : 'bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-500/20'
                      }`}
                    >
                      <span>{item.stockId} {item.name}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <span className="text-slate-500 text-xs italic">（自選名單為空，請由首頁新增關注代碼）</span>
              )}

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-amber-400 font-bold text-xs flex items-center gap-1">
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
        </div>

        {/* Lookback Days Selection Bar */}
        <div className="pt-3 border-t border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-sm font-bold text-white">自選回測歷史天數：</span>
            <span className="text-sm font-black font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
              過去 {lookbackDays} 個交易日
            </span>
          </div>

          {/* Presets and Slider */}
          <div className="flex flex-wrap items-center gap-2">
            {lookbackPresets.map(p => (
              <button
                key={p.value}
                onClick={() => setLookbackDays(p.value)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                  lookbackDays === p.value
                    ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                }`}
              >
                {p.label}
              </button>
            ))}

            {/* Custom slider input */}
            <div className="flex items-center gap-2 ml-2 pl-2 border-l border-slate-800">
              <span className="text-xs text-slate-400">滑桿微調:</span>
              <input
                type="range"
                min="5"
                max={Math.max(20, Math.min(100, (history.length || 20) - 15))}
                step="1"
                value={lookbackDays}
                onChange={e => setLookbackDays(parseInt(e.target.value) || 20)}
                className="w-24 h-1.5 bg-slate-800 rounded accent-indigo-500 cursor-pointer"
              />
              <span className="text-xs font-mono font-bold text-indigo-400 w-7 text-right">
                {lookbackDays}D
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Controller Block 2: Indicator Multi-Select with Accordion */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setShowIndicatorPanel(!showIndicatorPanel)}
            className="flex items-center gap-2 text-sm font-bold text-slate-300 hover:text-white transition-colors"
          >
            <Sliders className="w-4 h-4 text-indigo-400" />
            <span>自選 10 大指標與權重設定（目前已選 {selectedIndicators.length} 項指標）</span>
            {showIndicatorPanel ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <span className="text-xs text-slate-400 font-mono">
            改變指標或權重，勝率將立即重新動態計算
          </span>
        </div>

        {showIndicatorPanel && (
          <IndicatorSelector
            selectedIndicators={selectedIndicators}
            weights={indicatorWeights}
            onToggleIndicator={handleToggleIndicator}
            onWeightChange={handleWeightChange}
            onSelectAll={handleSelectAll}
            onClearAll={handleClearAll}
            onApplyPreset={handleApplyPreset}
            onNormalizeWeights={handleNormalizeWeights}
          />
        )}
      </div>

      {/* CORE PERFORMANCE SCOREBOARD */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Dynamic Win Rate */}
        <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/40 border border-indigo-500/30 rounded-2xl p-5 shadow-xl relative overflow-hidden">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              策略自訂真實勝率
            </span>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
              {summary.strategyRating}
            </span>
          </div>

          <div className="text-3xl sm:text-4xl font-black font-mono text-amber-400 my-2">
            {summary.winRate}%
          </div>

          <div className="text-xs text-slate-400 flex items-center justify-between pt-1 border-t border-slate-800">
            <span>成功: <strong className="text-emerald-400 font-mono">{summary.hitCount}</strong> 天</span>
            <span>未中: <strong className="text-red-400 font-mono">{summary.missCount}</strong> 天</span>
            <span>總測試: <strong className="text-white font-mono">{summary.testedBarsCount}</strong> 天</span>
          </div>
        </div>

        {/* Card 2: Direction Accuracy */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              多空方向預估吻合率
            </span>
          </div>

          <div className="text-3xl sm:text-4xl font-black font-mono text-emerald-400 my-2">
            {summary.directionAccuracy}%
          </div>

          <div className="text-xs text-slate-400 pt-1 border-t border-slate-800">
            依所選指標綜合得分，判斷隔日漲跌方向準確度
          </div>
        </div>

        {/* Card 3: Range Containment Rate */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-indigo-400" />
              動態支撐壓力包絡率
            </span>
          </div>

          <div className="text-3xl sm:text-4xl font-black font-mono text-indigo-400 my-2">
            {summary.rangeAccuracy}%
          </div>

          <div className="text-xs text-slate-400 pt-1 border-t border-slate-800">
            次日實際高低點落於動態演算區間之機率
          </div>
        </div>

        {/* Card 4: Simulated Strategy Return vs Benchmark */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <BarChart2 className="w-4 h-4 text-rose-400" />
              策略模擬累積報酬
            </span>
            <span className={`text-xs font-mono font-bold ${summary.alphaReturn >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              α {summary.alphaReturn >= 0 ? '+' : ''}{summary.alphaReturn}%
            </span>
          </div>

          <div className={`text-3xl sm:text-4xl font-black font-mono my-2 ${
            summary.simulatedTotalReturn >= 0 ? 'text-red-400' : 'text-emerald-400'
          }`}>
            {summary.simulatedTotalReturn >= 0 ? '+' : ''}{summary.simulatedTotalReturn}%
          </div>

          <div className="text-xs text-slate-400 flex items-center justify-between pt-1 border-t border-slate-800">
            <span>標的同期間漲跌：</span>
            <strong className={`font-mono ${summary.benchmarkReturn >= 0 ? 'text-red-400' : 'text-emerald-400'}`}>
              {summary.benchmarkReturn >= 0 ? '+' : ''}{summary.benchmarkReturn}%
            </strong>
          </div>
        </div>
      </div>

      {/* Attribution Analysis Snippet */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-white font-bold">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>【{quote?.name || activeStockId}】過去 {summary.lookbackDays} 日策略歸因診斷</span>
          </div>
          <p className="text-slate-300 leading-relaxed">
            您當前啟用了 <strong>{selectedIndicators.length}</strong> 項指標，主要主導指標為：
            <span className="text-amber-400 font-mono font-bold ml-1">{summary.topDrivers.join('、') || '均等分攤'}</span>。
            在近 {summary.lookbackDays} 個交易日中，此配置取得了 <strong>{summary.winRate}%</strong> 的實戰開獎命中率。
          </p>
        </div>
        <div className="shrink-0 text-right">
          <span className="text-slate-400">數據基準：</span>
          <span className="text-emerald-400 font-mono font-bold ml-1">奇摩股市真實日K歷史</span>
        </div>
      </div>

      {/* DAY-BY-DAY VERIFICATION TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        <div className="p-4 sm:p-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <span>📅</span>
              <span>過去 {summary.lookbackDays} 日逐日真實開獎與預測覆盤明細</span>
            </h3>
            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-800 text-slate-300">
              共 {filteredResults.length} 筆
            </span>
          </div>

          {/* Filter tabs and search */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-slate-950 rounded-xl p-1 border border-slate-800 text-xs">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                  statusFilter === 'all' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                全部 ({results.length})
              </button>
              <button
                onClick={() => setStatusFilter('hit')}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                  statusFilter === 'hit' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                命中 ({summary.hitCount})
              </button>
              <button
                onClick={() => setStatusFilter('miss')}
                className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                  statusFilter === 'miss' ? 'bg-red-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                未命中 ({summary.missCount})
              </button>
            </div>

            <input
              type="text"
              value={tableSearch}
              onChange={e => setTableSearch(e.target.value)}
              placeholder="搜尋日期或方向..."
              className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none w-36"
            />
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950/80 text-slate-400 border-b border-slate-800 font-medium">
                <th className="py-3 px-4">預測日期 → 開獎日</th>
                <th className="py-3 px-3 text-right">基準收盤價</th>
                <th className="py-3 px-4">依自選指標演算預測方向</th>
                <th className="py-3 px-3 text-right">動態下檔支撐</th>
                <th className="py-3 px-3 text-right">動態上檔壓力</th>
                <th className="py-3 px-4 text-center">次日實際量價 (低 / 高 / 收)</th>
                <th className="py-3 px-3 text-center">實際方向</th>
                <th className="py-3 px-3 text-center">判定結果</th>
                <th className="py-3 px-3 text-right">模擬損益</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredResults.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500 text-sm">
                    {isLoading ? '正在讀取歷史 K 線並依自選指標逐日驗證中...' : '無符合條件之回測資料'}
                  </td>
                </tr>
              ) : (
                filteredResults.map((r, idx) => {
                  const isHit = r.isHit === 'Hit (成功)';
                  const isPositiveReturn = r.simulatedReturnPct > 0;
                  const isNegativeReturn = r.simulatedReturnPct < 0;

                  return (
                    <tr
                      key={`${r.date}_${idx}`}
                      className="hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Date & Next Date */}
                      <td className="py-3 px-4 text-slate-300 font-semibold whitespace-nowrap">
                        <span>{r.date}</span>
                        <span className="text-slate-500 mx-1.5">→</span>
                        <span className="text-indigo-300">{r.nextDate}</span>
                      </td>

                      {/* Base Price */}
                      <td className="py-3 px-3 text-right font-bold text-white whitespace-nowrap">
                        {r.basePrice.toFixed(2)}
                      </td>

                      {/* Predicted Direction */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className="font-bold font-sans text-xs"
                          style={{ color: r.directionColor }}
                        >
                          {r.predDirection.split('(')[0]}
                        </span>
                        <span className="text-[10px] text-slate-500 ml-1">
                          ({r.compositeScore > 0 ? '+' : ''}{r.compositeScore}分)
                        </span>
                      </td>

                      {/* Predicted Support */}
                      <td className="py-3 px-3 text-right text-emerald-400 font-bold whitespace-nowrap">
                        {r.predSupport.toFixed(2)}
                      </td>

                      {/* Predicted Resistance */}
                      <td className="py-3 px-3 text-right text-red-400 font-bold whitespace-nowrap">
                        {r.predResistance.toFixed(2)}
                      </td>

                      {/* Actual Next Day Range */}
                      <td className="py-3 px-4 text-center whitespace-nowrap text-slate-300">
                        <span className="text-emerald-400">{r.actualLow.toFixed(2)}</span>
                        <span className="text-slate-600 mx-1">/</span>
                        <span className="text-red-400">{r.actualHigh.toFixed(2)}</span>
                        <span className="text-slate-600 mx-1">/</span>
                        <span className="text-white font-bold">{r.actualClose.toFixed(2)}</span>
                      </td>

                      {/* Actual Direction */}
                      <td className="py-3 px-3 text-center font-sans font-semibold whitespace-nowrap">
                        <span className={
                          r.actualDirection.includes('上漲')
                            ? 'text-red-400'
                            : r.actualDirection.includes('下跌')
                            ? 'text-emerald-400'
                            : 'text-slate-400'
                        }>
                          {r.actualDirection}
                        </span>
                      </td>

                      {/* Hit / Miss Status */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          isHit
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-red-500/20 text-red-400 border border-red-500/30'
                        }`}>
                          {isHit ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                          <span>{r.isHit}</span>
                        </span>
                      </td>

                      {/* Simulated Return */}
                      <td className="py-3 px-3 text-right font-bold whitespace-nowrap">
                        <span className={
                          isPositiveReturn ? 'text-red-400' : isNegativeReturn ? 'text-emerald-400' : 'text-slate-500'
                        }>
                          {isPositiveReturn ? '+' : ''}{r.simulatedReturnPct}%
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
        </div>
      )}
    </div>
  );
};
