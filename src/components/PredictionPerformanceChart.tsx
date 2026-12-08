import React, { useState, useEffect, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Sparkles,
  Award,
  Layers,
  ChevronDown,
  ChevronUp,
  Filter,
  Download,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Activity,
  ArrowRight,
  HelpCircle,
  Zap,
  Star,
  Plus,
  SlidersHorizontal
} from 'lucide-react';
import { PredictionRecord, PredictionPerformancePoint, CorrelationAnalysisSummary, WatchlistItem } from '../types';
import {
  loadPredictions,
  computePredictionPerformanceData,
  autoResolvePendingPredictions,
  autoSavePrediction,
  recordsToCsv
} from '../services/historyStorage';
import { getTaiwanMarketStatus, fetchRealStockData } from '../services/stockService';
import { requestAiPrediction } from '../services/indicatorEngine';
import {
  getWatchlist,
  subscribeWatchlist,
  toggleWatchlist,
  isStockInWatchlist
} from '../services/watchlistService';
import { WatchlistModal } from './WatchlistModal';

interface PredictionPerformanceChartProps {
  onSelectStock?: (stockId: string) => void;
}

export const PredictionPerformanceChart: React.FC<PredictionPerformanceChartProps> = ({ onSelectStock }) => {
  const [records, setRecords] = useState<PredictionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [resolveMessage, setResolveMessage] = useState<string | null>(null);

  // User Custom Watchlist States
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(getWatchlist());
  const [isWatchlistModalOpen, setIsWatchlistModalOpen] = useState(false);
  const [isBatchPredicting, setIsBatchPredicting] = useState(false);
  const [batchMessage, setBatchMessage] = useState<string | null>(null);

  // Filter States: Default to 'watchlist' if user has added stocks, otherwise 'all'
  const [selectedStockId, setSelectedStockId] = useState<string>(() => {
    const list = getWatchlist();
    return list.length > 0 ? 'watchlist' : 'all';
  });
  const [sampleLimit, setSampleLimit] = useState<number>(15);
  const [viewMode, setViewMode] = useState<'price' | 'pct'>('price');
  const [showTable, setShowTable] = useState(true);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  // Subscribe to watchlist changes across the entire application
  useEffect(() => {
    setWatchlist(getWatchlist());
    const unsub = subscribeWatchlist(updated => {
      setWatchlist(updated);
    });
    return unsub;
  }, []);

  // Load predictions from prediction_history.csv (or localStorage fallback)
  const fetchRecords = async () => {
    setIsLoading(true);
    try {
      const data = await loadPredictions();
      setRecords(data);
    } catch (err) {
      console.error('Failed to load prediction history:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  // Handle Auto-Resolve with real Yahoo Taiwan historical prices
  const handleAutoResolve = async () => {
    setIsResolving(true);
    setResolveMessage(null);
    try {
      const { records: updated, resolvedCount } = await autoResolvePendingPredictions(records);
      setRecords(updated);
      if (resolvedCount > 0) {
        setResolveMessage(`成功自動連線開獎 ${resolvedCount} 筆待確認紀錄，已同步寫入 prediction_history.csv！`);
      } else {
        setResolveMessage('目前無待開獎的歷史過期紀錄（今日預測需待明日收盤後開獎）。');
      }
      setTimeout(() => setResolveMessage(null), 5000);
    } catch (err) {
      console.error('Error resolving predictions:', err);
      setResolveMessage('自動開獎時發生網路問題，請稍後再試。');
    } finally {
      setIsResolving(false);
    }
  };

  // One-click batch generate AI predictions for user's watchlist stocks
  const handleBatchPredictWatchlist = async () => {
    if (watchlist.length === 0) return;
    setIsBatchPredicting(true);
    setBatchMessage('正在連線台股盤中即時行情，計算自選股多因子 AI 預測並存檔...');
    try {
      const { dateStr } = getTaiwanMarketStatus();
      let count = 0;

      for (const item of watchlist) {
        try {
          const stockData = await fetchRealStockData(item.stockId);
          const quote = stockData.quote;
          if (!quote || quote.currentPrice <= 0) continue;

          const prediction = await requestAiPrediction({
            stockId: item.stockId,
            stockName: `${quote.name}(${quote.symbol}) 走勢圖`,
            currentPrice: quote.currentPrice,
            selectedIndicators: ['fundamental', 'eps', 'ma', 'news'],
            indicatorWeights: {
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
            },
            history: stockData.history,
            fundamentals: quote.fundamentals,
            news: quote.news
          });

          if (prediction) {
            await autoSavePrediction({
              prediction_date: dateStr,
              stock_id: item.stockId,
              stock_name: `${quote.name}(${quote.symbol}) 走勢圖`,
              base_price: quote.currentPrice,
              pred_direction: prediction.predDirection,
              pred_next_low: prediction.dynamicSupport,
              pred_next_high: prediction.dynamicResistance
            });
            count++;
          }
        } catch (e) {
          console.warn(`Error generating prediction for ${item.stockId}:`, e);
        }
      }

      const updated = await loadPredictions();
      setRecords(updated);
      setSelectedStockId('watchlist');
      setBatchMessage(`已為 ${count} 檔自選股成功建立 AI 預測紀錄！已同步寫入 prediction_history.csv。`);
      setTimeout(() => setBatchMessage(null), 5000);
    } catch (err) {
      console.error('Batch predict error:', err);
      setBatchMessage('批次生成預測時發生異常，請重試。');
    } finally {
      setIsBatchPredicting(false);
    }
  };

  // Extract unique stock list for filtering, sorted with user's watchlist first
  const uniqueStocks = useMemo(() => {
    const map = new Map<string, string>();
    records.forEach(r => {
      if (r.stock_id && !map.has(r.stock_id)) {
        map.set(r.stock_id, r.stock_name.replace(' 走勢圖', ''));
      }
    });
    const list = Array.from(map.entries()).map(([id, name]) => ({
      id,
      name,
      isWatchlist: isStockInWatchlist(id)
    }));
    return list.sort((a, b) => {
      if (a.isWatchlist && !b.isWatchlist) return -1;
      if (!a.isWatchlist && b.isWatchlist) return 1;
      return a.id.localeCompare(b.id);
    });
  }, [records, watchlist]);

  // Compute performance points & correlation analysis (supporting watchlist filter)
  const performanceData = useMemo(() => {
    const watchlistIds = watchlist.map(w => w.stockId);
    return computePredictionPerformanceData(records, {
      stockId: selectedStockId,
      stockIds: watchlistIds,
      limit: sampleLimit
    });
  }, [records, selectedStockId, watchlist, sampleLimit]);

  const { points, summary } = performanceData;

  // Export updated CSV
  const handleExportCsv = () => {
    if (records.length === 0) return;
    const csv = recordsToCsv(records);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const { dateStr } = getTaiwanMarketStatus();
    link.href = url;
    link.setAttribute('download', `prediction_history_${dateStr.replace(/-/g, '')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // SVG Chart Geometry Calculations
  const chartWidth = 860;
  const chartHeight = 360;
  const padLeft = 60;
  const padRight = 60;
  const padTop = 35;
  const padBottom = 45;

  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;

  // X Coordinate Generator
  const getX = (idx: number) => {
    if (points.length <= 1) return padLeft + innerW / 2;
    return padLeft + idx * (innerW / (points.length - 1));
  };

  // Y Coordinate Generators
  // Right Axis: AI Score (-100 to +100)
  const getScoreY = (score: number) => {
    const clamped = Math.max(-100, Math.min(100, score));
    // -100 is bottom, +100 is top, 0 is middle
    return padTop + (1 - (clamped + 100) / 200) * innerH;
  };

  // Left Axis: Price or Return %
  const leftValues = useMemo(() => {
    if (points.length === 0) return { min: 0, max: 100 };
    if (viewMode === 'price') {
      const vals = points.flatMap(p => [p.basePrice, p.actualOpen, p.actualClose, p.actualHigh, p.actualLow]);
      const min = Math.min(...vals) * 0.96;
      const max = Math.max(...vals) * 1.04;
      return { min, max: Math.max(min + 1, max) };
    } else {
      const vals = points.flatMap(p => [p.openChangePct, p.closeChangePct, 0]);
      const min = Math.min(-3, Math.min(...vals) * 1.2);
      const max = Math.max(3, Math.max(...vals) * 1.2);
      return { min, max };
    }
  }, [points, viewMode]);

  const getLeftY = (val: number) => {
    const { min, max } = leftValues;
    const ratio = (val - min) / (max - min);
    return padTop + (1 - Math.max(0, Math.min(1, ratio))) * innerH;
  };

  // Score Zero Line Y
  const scoreZeroY = getScoreY(0);

  // Left Axis Zero Line Y (for Pct Mode)
  const leftZeroY = viewMode === 'pct' ? getLeftY(0) : null;

  // Active Hovered Point
  const activePoint = hoverIndex !== null && points[hoverIndex] ? points[hoverIndex] : null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl space-y-5">
      {/* ===================================================================== */}
      {/* 1. Header Toolbar */}
      {/* ===================================================================== */}
      <div className="p-5 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border-b border-slate-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                <span>🔮 歷史預測績效分析</span>
                <span className="text-xs font-mono font-normal text-slate-400">
                  (AI 得分 vs 實際開收盤走勢相關性)
                </span>
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-mono">
                prediction_history.csv
              </span>
            </div>
            <p className="text-xs text-slate-400">
              讀取實戰歷史存檔，將各次預測之「AI 多因子加權得分」與隔日真實「開盤價」、「收盤價」繪製於同一時間軸，驗證模型定價與方向準確度。
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2 self-start lg:self-center">
            <button
              onClick={handleAutoResolve}
              disabled={isResolving}
              className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-bold border border-emerald-500/30 flex items-center gap-1.5 transition-colors disabled:opacity-50 shadow-sm"
              title="自動連線奇摩歷史行情，將過去待開獎紀錄比對次日實際開盤/收盤價並寫入 CSV"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isResolving ? 'animate-spin' : ''}`} />
              <span>{isResolving ? '比對開獎中...' : '自動開獎同步'}</span>
            </button>

            <button
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition-colors"
              title="匯出 prediction_history.csv 歷史檔案"
            >
              <Download className="w-3.5 h-3.5" />
              <span>匯出歷史 CSV</span>
            </button>
          </div>
        </div>

        {/* Auto-Resolve Notification */}
        {resolveMessage && (
          <div className="mt-3 p-3 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs flex items-center justify-between gap-3 animate-fadeIn">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{resolveMessage}</span>
            </div>
            <button
              onClick={() => setResolveMessage(null)}
              className="text-slate-400 hover:text-white text-xs px-2 py-0.5"
            >
              ✕
            </button>
          </div>
        )}

        {/* Filter Controls Bar */}
        <div className="mt-4 pt-3.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Stock Filter */}
          <div className="flex items-center gap-2">
            <span className="text-slate-400 font-medium flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-indigo-400" />
              <span>標的篩選：</span>
            </span>
            <select
              value={selectedStockId}
              onChange={e => setSelectedStockId(e.target.value)}
              className="bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-xl px-2.5 py-1.5 text-white font-mono text-xs focus:outline-none"
            >
              <option value="watchlist" disabled={watchlist.length === 0}>
                ⭐ 我的自選股 ({watchlist.length > 0 ? `共 ${watchlist.length} 檔組合分析` : '目前為空，請由首頁新增'})
              </option>
              <option value="all">🌐 全部歷史標的 (共 {records.length} 筆)</option>
              {watchlist.length > 0 && (
                <optgroup label="── 我的自選標的 ──">
                  {watchlist.map(w => (
                    <option key={`wl-opt-${w.stockId}`} value={w.stockId}>
                      ⭐ {w.stockId} {w.name}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="── 歷史紀錄所有標的 ──">
                {uniqueStocks.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.isWatchlist ? '⭐ ' : ''}{s.id} {s.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {/* Sample Count Selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-medium">觀測樣本數：</span>
            {[5, 10, 15, 20, 0].map(cnt => (
              <button
                key={cnt}
                onClick={() => setSampleLimit(cnt)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium transition-colors ${
                  sampleLimit === cnt
                    ? 'bg-amber-600 text-white font-bold'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {cnt === 0 ? '全部' : `近${cnt}次`}
              </button>
            ))}
          </div>

          {/* View Mode Toggle: Price vs Pct */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setViewMode('price')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                viewMode === 'price' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              雙軸價位走勢 (元)
            </button>
            <button
              onClick={() => setViewMode('pct')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                viewMode === 'pct' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              漲跌幅對比 (%)
            </button>
          </div>
        </div>

        {/* Batch Predict Notification */}
        {batchMessage && (
          <div className="mt-3.5 p-3 rounded-xl bg-indigo-950/70 border border-indigo-500/40 text-indigo-300 text-xs flex items-center justify-between gap-3 animate-fadeIn">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{batchMessage}</span>
            </div>
            <button
              onClick={() => setBatchMessage(null)}
              className="text-slate-400 hover:text-white text-xs px-2 py-0.5"
            >
              ✕
            </button>
          </div>
        )}

        {/* User Watchlist Quick Filter Chips */}
        <div className="mt-3.5 pt-3 border-t border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap flex-1">
            <div className="flex items-center gap-1 text-[11px] font-bold text-amber-400 shrink-0 mr-1">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              <span>自選標的快速切換：</span>
            </div>

            <button
              type="button"
              onClick={() => setSelectedStockId('watchlist')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                selectedStockId === 'watchlist'
                  ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-white shadow-md shadow-amber-950/40 ring-1 ring-amber-400/40'
                  : 'bg-slate-950 hover:bg-slate-800 text-amber-300 border border-amber-500/30'
              }`}
            >
              <span>⭐ 我的自選股 ({watchlist.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedStockId('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                selectedStockId === 'all'
                  ? 'bg-indigo-600 text-white font-bold'
                  : 'bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              🌐 全市場 ({records.length})
            </button>

            {watchlist.length > 0 ? (
              watchlist.map(item => (
                <button
                  key={item.stockId}
                  type="button"
                  onClick={() => setSelectedStockId(item.stockId)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all flex items-center gap-1 ${
                    selectedStockId === item.stockId
                      ? 'bg-amber-600 text-white font-bold ring-1 ring-amber-300 shadow-sm'
                      : 'bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800'
                  }`}
                >
                  <span className="text-amber-400">★</span>
                  <span>{item.stockId}</span>
                  <span className="hidden sm:inline">{item.name}</span>
                </button>
              ))
            ) : (
              <span className="text-slate-500 text-xs italic px-2">
                （尚未新增自選標的，可在首頁或點選右方「管理自選股」新增）
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsWatchlistModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
              <span>管理自選股 ({watchlist.length})</span>
            </button>

            <button
              type="button"
              onClick={handleBatchPredictWatchlist}
              disabled={isBatchPredicting || watchlist.length === 0}
              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-indigo-600 hover:from-amber-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-indigo-950/30 disabled:opacity-50"
              title="一鍵將自選股進行 AI 預測並記錄至 prediction_history.csv"
            >
              <Sparkles className={`w-3.5 h-3.5 text-amber-200 ${isBatchPredicting ? 'animate-spin' : ''}`} />
              <span>{isBatchPredicting ? '生成預測中...' : '⚡ 為自選股生成 AI 預測存檔'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 2. Model Performance Scorecards */}
      {/* ===================================================================== */}
      <div className="px-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Pearson r Correlation */}
          <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-4 relative overflow-hidden">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-amber-400" />
                皮爾森相關係數 (Pearson r)
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                summary.pearsonR >= 0.35
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : summary.pearsonR <= -0.1
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              }`}>
                {summary.pearsonR >= 0 ? '+' : ''}{summary.pearsonR}
              </span>
            </div>

            <div className="my-2.5 flex items-baseline gap-2">
              <span className={`text-2xl sm:text-3xl font-black font-mono ${
                summary.pearsonR >= 0.35 ? 'text-emerald-400' : summary.pearsonR <= -0.1 ? 'text-rose-400' : 'text-amber-400'
              }`}>
                r = {summary.pearsonR >= 0 ? '+' : ''}{summary.pearsonR}
              </span>
              <span className="text-xs font-mono text-slate-500">
                (R²: {summary.rSquared})
              </span>
            </div>

            <div className="text-[11px] text-slate-400 truncate">
              {summary.correlationLabel}
            </div>
          </div>

          {/* Card 2: Direction Hit Rate */}
          <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium flex items-center gap-1.5">
                <Award className="w-4 h-4 text-emerald-400" />
                方向吻合勝率
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                樣本 {summary.sampleSize} 筆
              </span>
            </div>

            <div className="my-2.5">
              <span className="text-2xl sm:text-3xl font-black font-mono text-emerald-400">
                {summary.hitRate}%
              </span>
            </div>

            <div className="text-[11px] text-slate-400">
              AI 得分方向 (多/空) 與次日真實漲跌吻合比率
            </div>
          </div>

          {/* Card 3: Bullish Return vs Bearish Return */}
          <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-rose-400" />
                多空預測平均實質漲跌
              </span>
            </div>

            <div className="my-2 flex items-center justify-between font-mono text-sm pt-1">
              <div>
                <span className="text-slate-400 text-xs">看漲平均: </span>
                <strong className={`font-bold ${summary.avgReturnWhenBullish >= 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                  {summary.avgReturnWhenBullish >= 0 ? '+' : ''}{summary.avgReturnWhenBullish}%
                </strong>
              </div>
              <div>
                <span className="text-slate-400 text-xs">看跌平均: </span>
                <strong className={`font-bold ${summary.avgReturnWhenBearish >= 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                  {summary.avgReturnWhenBearish >= 0 ? '+' : ''}{summary.avgReturnWhenBearish}%
                </strong>
              </div>
            </div>

            <div className="text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
              多空利差 α: <strong className="text-amber-400 font-mono">{(summary.avgReturnWhenBullish - summary.avgReturnWhenBearish).toFixed(2)}%</strong>
            </div>
          </div>

          {/* Card 4: Forecast Sample Counts */}
          <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-indigo-400" />
                AI 得分多空分佈
              </span>
              <span className="text-[11px] font-mono text-amber-400">
                均分: {summary.avgScore > 0 ? '+' : ''}{summary.avgScore}
              </span>
            </div>

            <div className="my-2.5 flex items-center gap-3 text-xs font-mono">
              <span className="text-red-400 font-bold">看漲: {summary.bullishPredictionsCount} 次</span>
              <span className="text-slate-600">|</span>
              <span className="text-emerald-400 font-bold">看跌: {summary.bearishPredictionsCount} 次</span>
              <span className="text-slate-600">|</span>
              <span className="text-amber-400">震盪: {summary.neutralPredictionsCount} 次</span>
            </div>

            <div className="text-[11px] text-slate-400">
              各次預測皆獨立存檔於 prediction_history.csv
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 3. Interactive Correlation Line Chart */}
      {/* ===================================================================== */}
      <div className="px-5">
        <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-4 sm:p-5 relative">
          {/* Chart Legends & Mode Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs mb-3 font-medium">
            <div className="flex flex-wrap items-center gap-4">
              {/* Score Line Legend */}
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-amber-400 ring-2 ring-amber-400/30" />
                <span className="text-amber-300 font-bold">AI 加權得分 (右軸 -100~+100)</span>
              </div>

              {/* Actual Open Legend */}
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-sky-400" />
                <span className="text-sky-300 font-semibold">次日實際開盤價</span>
              </div>

              {/* Actual Close Legend */}
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-red-400" />
                <span className="text-red-300 font-semibold">次日實際收盤價</span>
              </div>

              {viewMode === 'price' && (
                <div className="flex items-center gap-1.5">
                  <span className="w-3.5 h-0.5 bg-slate-500 border-t border-dashed border-slate-300" />
                  <span className="text-slate-400 font-mono">預測基準價</span>
                </div>
              )}
            </div>

            <div className="text-[11px] text-slate-500 font-mono">
              滑鼠移至節點檢視單筆預測詳情
            </div>
          </div>

          {/* SVG Chart Area */}
          {points.length === 0 ? (
            <div className="py-14 px-6 text-center text-slate-400 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
                <Star className="w-6 h-6 fill-amber-400/20" />
              </div>
              <p className="text-sm font-semibold text-white">
                {selectedStockId === 'watchlist'
                  ? `目前自選股 (${watchlist.map(w => w.stockId).join(', ')}) 在歷史紀錄中尚未有預測存檔`
                  : '目前篩選條件下無相應歷史預測數據'}
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                點擊下方按鈕，系統將自動連線台股即時行情，為自選股一鍵計算多因子 AI 預測並記錄至 prediction_history.csv！
              </p>
              <button
                type="button"
                onClick={handleBatchPredictWatchlist}
                disabled={isBatchPredicting || watchlist.length === 0}
                className="px-4 py-2 bg-gradient-to-r from-amber-600 to-indigo-600 hover:from-amber-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl inline-flex items-center gap-2 shadow-lg shadow-amber-950/40 disabled:opacity-50"
              >
                <Sparkles className={`w-4 h-4 text-amber-200 ${isBatchPredicting ? 'animate-spin' : ''}`} />
                <span>{isBatchPredicting ? '正在生成預測中...' : '⚡ 一鍵為自選股生成 AI 預測存檔'}</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full h-auto min-w-[700px] select-none"
              >
                <defs>
                  {/* Score Area Gradient */}
                  <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.0" />
                  </linearGradient>

                  {/* Price Area Gradient */}
                  <linearGradient id="priceAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.0" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines for Left Axis */}
                {[0, 0.25, 0.5, 0.75, 1].map((r, i) => {
                  const y = padTop + r * innerH;
                  const leftVal = leftValues.max - r * (leftValues.max - leftValues.min);
                  return (
                    <g key={i}>
                      <line
                        x1={padLeft}
                        y1={y}
                        x2={chartWidth - padRight}
                        y2={y}
                        stroke="#1E293B"
                        strokeWidth="1"
                        strokeDasharray={r === 0.5 ? '2,2' : undefined}
                      />
                      {/* Left Axis Tick Text */}
                      <text
                        x={padLeft - 8}
                        y={y + 3.5}
                        fill="#64748B"
                        fontSize="10"
                        fontFamily="monospace"
                        textAnchor="end"
                      >
                        {viewMode === 'price' ? leftVal.toFixed(1) : `${leftVal > 0 ? '+' : ''}${leftVal.toFixed(1)}%`}
                      </text>
                    </g>
                  );
                })}

                {/* Right Axis Score Ticks (-100, -50, 0, +50, +100) */}
                {[-100, -50, 0, 50, 100].map(sc => {
                  const y = getScoreY(sc);
                  return (
                    <g key={`score_${sc}`}>
                      <text
                        x={chartWidth - padRight + 8}
                        y={y + 3.5}
                        fill={sc > 0 ? '#F59E0B' : sc < 0 ? '#38BDF8' : '#94A3B8'}
                        fontSize="10"
                        fontFamily="monospace"
                        fontWeight={sc === 0 ? 'bold' : 'normal'}
                        textAnchor="start"
                      >
                        {sc > 0 ? `+${sc}` : sc}分
                      </text>
                    </g>
                  );
                })}

                {/* Score Zero Baseline (Amber Dashed) */}
                <line
                  x1={padLeft}
                  y1={scoreZeroY}
                  x2={chartWidth - padRight}
                  y2={scoreZeroY}
                  stroke="#F59E0B"
                  strokeWidth="1.2"
                  strokeDasharray="4,4"
                  opacity="0.5"
                />

                {/* Left Zero Baseline for Pct Mode */}
                {leftZeroY !== null && (
                  <line
                    x1={padLeft}
                    y1={leftZeroY}
                    x2={chartWidth - padRight}
                    y2={leftZeroY}
                    stroke="#475569"
                    strokeWidth="1"
                  />
                )}

                {/* Base Price Line (Price Mode Only) */}
                {viewMode === 'price' && (
                  <polyline
                    fill="none"
                    stroke="#475569"
                    strokeWidth="1.5"
                    strokeDasharray="3,3"
                    points={points.map((p, idx) => `${getX(idx)},${getLeftY(p.basePrice)}`).join(' ')}
                  />
                )}

                {/* Actual Open Price / Pct Polyline */}
                <polyline
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2"
                  points={points.map((p, idx) => `${getX(idx)},${getLeftY(viewMode === 'price' ? p.actualOpen : p.openChangePct)}`).join(' ')}
                />

                {/* Actual Close Price / Pct Polyline */}
                <polyline
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="2.5"
                  points={points.map((p, idx) => `${getX(idx)},${getLeftY(viewMode === 'price' ? p.actualClose : p.closeChangePct)}`).join(' ')}
                />

                {/* AI Score Polyline (Right Axis) */}
                <polyline
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth="2.8"
                  points={points.map((p, idx) => `${getX(idx)},${getScoreY(p.aiScore)}`).join(' ')}
                />

                {/* Interactive Points and Anchors */}
                {points.map((p, idx) => {
                  const cx = getX(idx);
                  const scoreY = getScoreY(p.aiScore);
                  const openY = getLeftY(viewMode === 'price' ? p.actualOpen : p.openChangePct);
                  const closeY = getLeftY(viewMode === 'price' ? p.actualClose : p.closeChangePct);
                  const isHovered = hoverIndex === idx;

                  return (
                    <g key={p.id}>
                      {/* Vertical Indicator on Hover */}
                      {isHovered && (
                        <line
                          x1={cx}
                          y1={padTop}
                          x2={cx}
                          y2={chartHeight - padBottom}
                          stroke="#6366F1"
                          strokeWidth="1.5"
                          strokeDasharray="3,3"
                        />
                      )}

                      {/* Actual Open Marker (Sky Diamond/Square) */}
                      <circle
                        cx={cx}
                        cy={openY}
                        r={isHovered ? 5 : 3.5}
                        fill="#38BDF8"
                        stroke="#0F172A"
                        strokeWidth="1.5"
                      />

                      {/* Actual Close Marker (Red/Green Circle) */}
                      <circle
                        cx={cx}
                        cy={closeY}
                        r={isHovered ? 6 : 4}
                        fill={p.closeChangePct >= 0 ? '#EF4444' : '#10B981'}
                        stroke="#FFFFFF"
                        strokeWidth="1.5"
                      />

                      {/* AI Score Marker (Amber Diamond) */}
                      <rect
                        x={cx - (isHovered ? 5.5 : 4)}
                        y={scoreY - (isHovered ? 5.5 : 4)}
                        width={isHovered ? 11 : 8}
                        height={isHovered ? 11 : 8}
                        fill="#F59E0B"
                        stroke="#1E293B"
                        strokeWidth="1.5"
                        transform={`rotate(45 ${cx} ${scoreY})`}
                      />

                      {/* X Axis Date Label */}
                      <text
                        x={cx}
                        y={chartHeight - padBottom + 16}
                        fill={isHovered ? '#FFFFFF' : '#94A3B8'}
                        fontSize="10"
                        fontFamily="monospace"
                        fontWeight={isHovered ? 'bold' : 'normal'}
                        textAnchor="middle"
                      >
                        {p.date.slice(5)}
                      </text>
                      <text
                        x={cx}
                        y={chartHeight - padBottom + 28}
                        fill={isHovered ? '#F59E0B' : '#64748B'}
                        fontSize="9"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {p.stockId}
                      </text>

                      {/* Transparent Hover Target Area */}
                      <rect
                        x={cx - (innerW / (points.length * 2 || 1))}
                        y={padTop}
                        width={innerW / (points.length || 1)}
                        height={innerH + padBottom}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoverIndex(idx)}
                        onClick={() => {
                          if (onSelectStock) onSelectStock(p.stockId);
                        }}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          {/* Hover Tooltip Box */}
          {activePoint && (
            <div className="mt-3 p-4 rounded-xl bg-slate-900 border border-indigo-500/50 shadow-xl flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
              <div className="flex items-center gap-3">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse" />
                <div>
                  <div className="text-white font-bold flex items-center gap-2">
                    <span>{activePoint.date} 預測</span>
                    <span className="text-amber-400 font-bold">{activePoint.stockName} ({activePoint.stockId})</span>
                    <span className={`px-2 py-0.2 rounded text-[10px] font-bold ${
                      activePoint.isHit === 'Hit (成功)'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : activePoint.isHit === 'Miss (未命中)'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      {activePoint.isHit}
                    </span>
                  </div>
                  <div className="text-slate-400 text-[11px] mt-0.5">
                    預測方向：<strong>{activePoint.predDirection}</strong>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-5">
                <div>
                  <span className="text-slate-400">AI 加權得分：</span>
                  <strong className={`text-sm font-bold ${activePoint.aiScore >= 0 ? 'text-amber-400' : 'text-sky-400'}`}>
                    {activePoint.aiScore > 0 ? '+' : ''}{activePoint.aiScore} 分
                  </strong>
                </div>

                <div>
                  <span className="text-slate-400">預測基準價：</span>
                  <span className="text-white font-bold">{activePoint.basePrice.toFixed(2)}</span>
                </div>

                <div>
                  <span className="text-slate-400">次日實際開盤：</span>
                  <span className="text-sky-300 font-bold">
                    {activePoint.actualOpen.toFixed(2)}
                    <span className="text-[10px] ml-1">({activePoint.openChangePct > 0 ? '+' : ''}{activePoint.openChangePct}%)</span>
                  </span>
                </div>

                <div>
                  <span className="text-slate-400">次日實際收盤：</span>
                  <span className={`font-bold ${activePoint.closeChangePct >= 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                    {activePoint.actualClose.toFixed(2)}
                    <span className="text-[10px] ml-1">({activePoint.closeChangePct > 0 ? '+' : ''}{activePoint.closeChangePct}%)</span>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 4. Detailed Historical Records Table */}
      {/* ===================================================================== */}
      <div className="px-5 pb-5">
        <div className="bg-slate-950 border border-slate-800/80 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between gap-3">
            <button
              onClick={() => setShowTable(!showTable)}
              className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white hover:text-amber-300 transition-colors"
            >
              <span>📋 歷史預測詳細比對紀錄明細 (共 {points.length} 筆樣本)</span>
              {showTable ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <span className="text-[11px] text-slate-500 font-mono">
              數據來源：prediction_history.csv
            </span>
          </div>

          {showTable && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-900/80 text-slate-400 border-b border-slate-800 font-medium">
                    <th className="py-2.5 px-3">預測日期</th>
                    <th className="py-2.5 px-3">標的名稱</th>
                    <th className="py-2.5 px-3 text-right">AI得分</th>
                    <th className="py-2.5 px-3">預測方向</th>
                    <th className="py-2.5 px-3 text-right">基準收盤價</th>
                    <th className="py-2.5 px-3 text-right">實際開盤價</th>
                    <th className="py-2.5 px-3 text-right">實際收盤價</th>
                    <th className="py-2.5 px-3 text-right">次日收盤漲跌</th>
                    <th className="py-2.5 px-3 text-center">判定狀態</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50 font-mono">
                  {points.map((p, idx) => (
                    <tr
                      key={p.id}
                      className={`hover:bg-slate-800/30 transition-colors ${
                        hoverIndex === idx ? 'bg-slate-800/50 ring-1 ring-indigo-500/30' : ''
                      }`}
                      onMouseEnter={() => setHoverIndex(idx)}
                    >
                      <td className="py-2.5 px-3 text-slate-300">{p.date}</td>
                      <td className="py-2.5 px-3 font-semibold text-white">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const res = toggleWatchlist(p.stockId, p.stockName);
                              setWatchlist(res.list);
                            }}
                            title={isStockInWatchlist(p.stockId) ? '點擊從自選股移除' : '點擊加入我的自選股'}
                            className="p-1 rounded hover:bg-slate-800 transition-colors shrink-0"
                          >
                            <Star className={`w-3.5 h-3.5 transition-colors ${
                              isStockInWatchlist(p.stockId)
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-600 hover:text-amber-400'
                            }`} />
                          </button>
                          <span>{p.stockName}</span>
                          <span className="text-slate-500 text-[11px]">({p.stockId})</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold">
                        <span className={p.aiScore >= 20 ? 'text-amber-400' : p.aiScore <= -20 ? 'text-sky-400' : 'text-slate-300'}>
                          {p.aiScore > 0 ? '+' : ''}{p.aiScore}分
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[11px] font-sans">
                        {p.predDirection.split('(')[0]}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">
                        {p.basePrice.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-sky-300 font-semibold">
                        {p.actualOpen.toFixed(2)}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-bold ${
                        p.closeChangePct >= 0 ? 'text-red-400' : 'text-emerald-400'
                      }`}>
                        {p.actualClose.toFixed(2)}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-bold ${
                        p.closeChangePct >= 0 ? 'text-red-400' : 'text-emerald-400'
                      }`}>
                        {p.closeChangePct >= 0 ? '+' : ''}{p.closeChangePct}%
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          p.isHit === 'Hit (成功)'
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : p.isHit === 'Miss (未命中)'
                            ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}>
                          {p.isHit}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Watchlist Management Modal */}
      <WatchlistModal
        isOpen={isWatchlistModalOpen}
        onClose={() => setIsWatchlistModalOpen(false)}
        onSelectStock={(stockId) => {
          setSelectedStockId(stockId);
          if (onSelectStock) onSelectStock(stockId);
        }}
        onTriggerBatchPredict={handleBatchPredictWatchlist}
        isPredictingBatch={isBatchPredicting}
      />
    </div>
  );
};
