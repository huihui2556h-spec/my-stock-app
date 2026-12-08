import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Star,
  Search,
  Plus,
  Trash2,
  TrendingUp,
  TrendingDown,
  Activity,
  ShieldAlert,
  Sparkles,
  BarChart3,
  Compass,
  AlertTriangle,
  CheckCircle2,
  DollarSign,
  Layers,
  ArrowRight,
  RefreshCw,
  Edit3,
  Save,
  Copy,
  Info,
  LogIn
} from 'lucide-react';
import { HoldingDiagnosticReport, StockHistoryPoint, StockQuote, WatchlistItem } from '../types';
import {
  getWatchlist,
  subscribeWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  updateWatchlistItemHolding,
  sanitizeStockId
} from '../services/watchlistService';
import { fetchRealStockData, getStockMetadata, fetchDailyTopVolumeStocks, DEFAULT_TOP_VOLUME_STOCKS, TopVolumeStock } from '../services/stockService';
import { generateHoldingDiagnosticReport } from '../services/diagnosticEngine';
import { RealFundamentalsNewsPanel } from './RealFundamentalsNewsPanel';
import { useAuth } from '../context/AuthContext';

interface WatchlistViewProps {
  onBack: () => void;
  onSelectStockWithMode: (stockId: string, mode: 'forecast' | 'realtime' | 'backtest') => void;
  initialStockId?: string;
}

export const WatchlistView: React.FC<WatchlistViewProps> = ({
  onBack,
  onSelectStockWithMode,
  initialStockId
}) => {
  const { user, login } = useAuth();
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(getWatchlist());
  const [activeStockId, setActiveStockId] = useState<string>(initialStockId || (getWatchlist()[0]?.stockId || ''));
  const [stockInput, setStockInput] = useState('');
  const [notification, setNotification] = useState<string | null>(null);
  const [topVolumeStocks, setTopVolumeStocks] = useState<TopVolumeStock[]>(DEFAULT_TOP_VOLUME_STOCKS);

  useEffect(() => {
    fetchDailyTopVolumeStocks().then(res => {
      if (res.topEquities && res.topEquities.length > 0) {
        setTopVolumeStocks(res.topEquities.slice(0, 5));
      }
    });
  }, []);

  // Active Stock Data
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [history, setHistory] = useState<StockHistoryPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Holding Cost Inputs (per active stock)
  const [isEditingHolding, setIsEditingHolding] = useState(false);
  const [costInput, setCostInput] = useState<string>('');
  const [sharesInput, setSharesInput] = useState<string>('');
  const [targetInput, setTargetInput] = useState<string>('');

  // Subscribe to watchlist updates
  useEffect(() => {
    setWatchlist(getWatchlist());
    const unsub = subscribeWatchlist(updated => {
      setWatchlist(updated);
      if (updated.length > 0 && (!activeStockId || !updated.some(item => item.stockId === activeStockId))) {
        setActiveStockId(updated[0].stockId);
      }
    });
    return unsub;
  }, [activeStockId]);

  const activeItem = useMemo(() => {
    return watchlist.find(item => item.stockId === activeStockId);
  }, [watchlist, activeStockId]);

  // Sync holding inputs when active stock changes
  useEffect(() => {
    if (activeItem) {
      setCostInput(activeItem.costPrice !== undefined ? String(activeItem.costPrice) : '');
      setSharesInput(activeItem.shares !== undefined ? String(activeItem.shares) : '');
      setTargetInput(activeItem.targetPrice !== undefined ? String(activeItem.targetPrice) : '');
    } else {
      setCostInput('');
      setSharesInput('');
      setTargetInput('');
    }
    setIsEditingHolding(false);
  }, [activeStockId, activeItem]);

  // Fetch real quote & history for active stock
  const loadActiveStockData = async (stockId: string) => {
    if (!stockId) return;
    setIsLoading(true);
    try {
      const res = await fetchRealStockData(stockId);
      if (res && res.quote) {
        setQuote(res.quote);
        setHistory(res.history || []);

        // Auto-update watchlist item name & sector in state and localStorage if it had a placeholder name
        if (res.quote.name && !res.quote.name.startsWith('台股 ')) {
          setWatchlist(prev => {
            const idx = prev.findIndex(item => item.stockId === stockId);
            if (idx >= 0 && (prev[idx].name.startsWith('台股 ') || !prev[idx].name || prev[idx].name !== res.quote.name)) {
              const updated = [...prev];
              updated[idx] = {
                ...updated[idx],
                name: res.quote.name,
                sector: res.quote.sector || updated[idx].sector
              };
              localStorage.setItem('taiwan_stock_user_watchlist_v2', JSON.stringify(updated));
              return updated;
            }
            return prev;
          });
        }
      }
    } catch (err) {
      console.error('Failed to load stock data in WatchlistView:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (activeStockId) {
      loadActiveStockData(activeStockId);
    } else {
      setQuote(null);
      setHistory([]);
    }
  }, [activeStockId]);

  const showNotice = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3500);
  };

  // Add stock to watchlist
  const handleAddStock = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = sanitizeStockId(stockInput);
    if (!clean) return;

    if (watchlist.some(w => sanitizeStockId(w.stockId) === clean)) {
      showNotice(`⚠️ 標的 ${clean} 已經在您的自選股清單中`);
      return;
    }

    const meta = getStockMetadata(clean);
    const updated = addToWatchlist(clean, meta.name, meta.sector);
    setWatchlist(updated);
    setActiveStockId(clean);
    setStockInput('');
    showNotice(`✅ 已成功新增 ${clean} ${meta.name} 至自選股！`);
  };

  const handleAddStockWithCode = (code: string) => {
    const clean = sanitizeStockId(code);
    if (!clean) return;
    if (watchlist.some(w => sanitizeStockId(w.stockId) === clean)) {
      showNotice(`⚠️ 標的 ${clean} 已經在您的自選股清單中`);
      return;
    }
    const meta = getStockMetadata(clean);
    const updated = addToWatchlist(clean, meta.name, meta.sector);
    setWatchlist(updated);
    setActiveStockId(clean);
    showNotice(`✅ 已成功新增 ${clean} ${meta.name} 至自選股！`);
  };

  // Remove stock from watchlist
  const handleRemoveStock = (e: React.MouseEvent, stockId: string) => {
    e.stopPropagation();
    const clean = sanitizeStockId(stockId);
    const updated = removeFromWatchlist(clean);
    setWatchlist(updated);
    if (activeStockId === clean) {
      setActiveStockId(updated[0]?.stockId || '');
    }
    showNotice(`🗑️ 已將 ${clean} 從自選股移除`);
  };

  // Save holding cost & shares
  const handleSaveHolding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStockId) return;

    const cost = costInput.trim() ? parseFloat(costInput.trim()) : undefined;
    const shares = sharesInput.trim() ? parseFloat(sharesInput.trim()) : undefined;
    const target = targetInput.trim() ? parseFloat(targetInput.trim()) : undefined;

    const updated = updateWatchlistItemHolding(activeStockId, {
      costPrice: cost && !isNaN(cost) ? cost : undefined,
      shares: shares && !isNaN(shares) ? shares : undefined,
      targetPrice: target && !isNaN(target) ? target : undefined
    });
    setWatchlist(updated);
    setIsEditingHolding(false);
    showNotice(`💾 已成功儲存 ${activeStockId} 的持股成本與張數設定！`);
  };

  // Generate Diagnostic Report
  const diagnosticReport: HoldingDiagnosticReport | null = useMemo(() => {
    if (!quote || quote.stockId !== activeStockId) return null;
    return generateHoldingDiagnosticReport({
      quote,
      history,
      holding: {
        costPrice: activeItem?.costPrice,
        shares: activeItem?.shares,
        targetPrice: activeItem?.targetPrice
      },
      sector: activeItem?.sector || quote.sector || '台股標的'
    });
  }, [quote, history, activeItem, activeStockId]);

  // Copy report to clipboard
  const handleCopyReport = () => {
    if (!diagnosticReport) return;
    const rep = diagnosticReport;
    const text = `【台股 AI 持股深度診斷報告】
標的：${rep.stockName} (${rep.stockId})
現價：${rep.currentPrice} 元 (${rep.percentDiff >= 0 ? '+' : ''}${rep.percentDiff}%)
AI 健康度評分：${rep.healthScore} 分
持股處置建議：${rep.verdictLabel}
AI 診斷核心：${rep.verdictSummary}
🛡️ 核心防守停損價：${rep.defensePoint} 元 (${rep.defenseRationale})
🎯 第一段分批減碼價：${rep.firstTarget} 元
🚀 第二段波段滿足價：${rep.secondTarget} 元
⚖️ 賺賠比：${rep.riskRewardRatio}
突破劇本：${rep.scenarios.breakout}
防守劇本：${rep.scenarios.pullback}
產出時間：${rep.generatedAt}`;

    navigator.clipboard.writeText(text);
    showNotice('📋 已成功將 AI 持股診斷報告複製至剪貼簿！');
  };

  return (
    <div className="space-y-6 py-2">
      {/* ===================================================================== */}
      {/* 1. Top Navigation & Header */}
      {/* ===================================================================== */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold border border-slate-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>⬅️ 返回首頁</span>
        </button>

        <div className="flex-1 min-w-[240px]">
          <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
            <span className="text-amber-400">⭐</span>
            <span>自選股中心 ＆ AI 持股深度診斷報告</span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            管理您關注的自選股票，輸入持股成本即可獲得多因子技術趨勢、健康度評分與作戰處置劇本
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeStockId && (
            <button
              onClick={() => loadActiveStockData(activeStockId)}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 font-semibold border border-slate-700 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-amber-400' : ''}`} />
              <span>重新載入行情</span>
            </button>
          )}

          <button
            onClick={() => onSelectStockWithMode(activeStockId || '2330', 'backtest')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-xs text-indigo-300 font-semibold border border-indigo-500/30 transition-colors"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>前往回測中心</span>
          </button>
        </div>
      </div>

      {/* Cloud Synchronization Status Banner */}
      {user ? (
        <div className="p-3 rounded-xl bg-slate-900 border border-emerald-500/30 text-xs text-slate-300 flex items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
            <span>
              <strong className="text-white">已登入個人雲端帳號：</strong>
              <span className="text-emerald-400 font-semibold">{user.displayName || user.email}</span>。您的專屬自選股清單與個人持股成本已即時加密同步至 Firebase 雲端資料庫。
            </span>
          </div>
          <span className="text-[10px] text-emerald-400 font-mono px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 shrink-0">
            雲端已同步
          </span>
        </div>
      ) : (
        <div className="p-3 rounded-xl bg-gradient-to-r from-indigo-950/70 via-slate-900 to-slate-900 border border-indigo-500/30 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded bg-indigo-500/20 text-indigo-400">☁️</span>
            <span>
              <strong className="text-white">目前為本機離線模式：</strong>
              Google 登入後即可在不同手機、平板與電腦隨時同步您專屬的自選股與持股診斷數據，換裝置也不怕遺失！
            </span>
          </div>
          <button
            onClick={login}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 flex-shrink-0 shadow-sm"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Google 登入同步自選股</span>
          </button>
        </div>
      )}

      {/* Alert Notification Toast */}
      {notification && (
        <div className="p-3 rounded-xl bg-indigo-950/80 border border-indigo-500/40 text-xs text-indigo-300 flex items-center justify-between gap-2 shadow-lg animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{notification}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-slate-400 hover:text-white text-xs px-1.5 py-0.5"
          >
            ✕
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. Watchlist Management Toolbar (Add & Switcher) */}
      {/* ===================================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xl space-y-4">
        {/* Form to Add New Stock */}
        <form onSubmit={handleAddStock} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={stockInput}
              onChange={e => setStockInput(e.target.value)}
              placeholder="輸入股票代碼新增至自選股（例如：2330, 2603, 3017, 2454, 2382）"
              className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 focus:border-amber-500 rounded-xl text-white text-xs sm:text-sm font-mono placeholder:text-slate-500 focus:outline-none transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={!stockInput.trim()}
            className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-colors shrink-0 shadow-md shadow-amber-950/30"
          >
            <Plus className="w-4 h-4" />
            <span>新增自選股</span>
          </button>
        </form>

        {/* Quick Add Top Volume Stocks */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
          <span className="text-[11px] text-amber-400 font-bold flex items-center gap-1">
            <span>🔥 每日交易量大前五名快速加入：</span>
          </span>
          {topVolumeStocks.map(s => {
            const inList = watchlist.some(w => sanitizeStockId(w.stockId) === s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => handleAddStockWithCode(s.id)}
                disabled={inList}
                title={`每日成交量：${s.volumeStr}`}
                className={`text-[11px] px-2.5 py-1 rounded-xl font-mono transition-colors flex items-center gap-1.5 ${
                  inList
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed line-through'
                    : 'bg-slate-800 hover:bg-amber-600/30 text-amber-200 hover:text-white border border-amber-500/30 cursor-pointer shadow-sm'
                }`}
              >
                <span className="font-bold text-white">{s.id} {s.name}</span>
                <span className="text-[10px] text-amber-300 font-medium bg-amber-500/20 px-1 rounded">{s.volumeStr}</span>
                {!inList && <Plus className="w-3 h-3 text-amber-400" />}
              </button>
            );
          })}
        </div>

        {/* Watchlist Horizontal Stock Tabs */}
        <div className="pt-3 border-t border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap flex-1">
            <span className="text-amber-400 text-xs font-bold flex items-center gap-1 shrink-0 mr-1">
              <Star className="w-3.5 h-3.5 fill-amber-400" />
              <span>切換持股診斷：</span>
            </span>

            {watchlist.length === 0 ? (
              <span className="text-slate-500 text-xs italic">
                （目前尚未新增自選股，請由上方輸入代碼開始建立您的投資清單）
              </span>
            ) : (
              watchlist.map(item => {
                const isSelected = activeStockId === item.stockId;
                return (
                  <div
                    key={item.stockId}
                    onClick={() => setActiveStockId(item.stockId)}
                    className={`group px-3 py-1.5 rounded-xl cursor-pointer text-xs font-mono transition-all flex items-center gap-2 border select-none ${
                      isSelected
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-md shadow-amber-950/40 ring-1 ring-amber-400/40'
                        : 'bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-800'
                    }`}
                  >
                    <span className="font-bold text-amber-400">★</span>
                    <span className="font-bold">{item.stockId}</span>
                    <span className="font-sans font-medium">{item.name}</span>
                    {item.costPrice && (
                      <span className="text-[10px] px-1 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-mono">
                        持股
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleRemoveStock(e, item.stockId)}
                      title="從自選股移除"
                      className="text-slate-600 hover:text-rose-400 p-0.5 rounded transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 3. Empty State (When Watchlist is Empty) */}
      {/* ===================================================================== */}
      {watchlist.length === 0 ? (
        <div className="py-16 px-6 bg-slate-900 border border-dashed border-slate-800 rounded-2xl text-center space-y-4 shadow-xl">
          <div className="w-16 h-16 rounded-3xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
            <Star className="w-8 h-8 fill-amber-400/20" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white">您的自選股名單目前為空</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              系統未預設任何股票代碼。請在上方輸入您關注或持有的台股代碼（例如：2330、2603、3017、2454），AI 將自動連線盤中即時行情並產出深度持股診斷報告！
            </p>
          </div>
        </div>
      ) : !diagnosticReport ? (
        <div className="py-16 text-center text-slate-400 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
          <RefreshCw className="w-8 h-8 mx-auto animate-spin text-amber-400" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-200">
              正在連線奇摩即時行情並運算 {activeStockId} 的 AI 持股診斷報告...
            </p>
            <p className="text-xs text-slate-500">
              若即時行情延遲，系統將自動啟動本機多因子技術分析模型
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadActiveStockData(activeStockId)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 border border-slate-700 transition-colors shadow-sm"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>點此手動重新載入</span>
          </button>
        </div>
      ) : (
        /* ===================================================================== */
        /* 4. Active Stock Holding Diagnostic Report Content */
        /* ===================================================================== */
        <div className="space-y-6">
          {/* Section 4.1: Stock Header Banner & User Holding Cost Form */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              {/* Left Quote Info */}
              <div className="space-y-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-2">
                    <span>{diagnosticReport.stockName}</span>
                    <span className="font-mono text-amber-400 text-xl font-bold bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20">
                      {diagnosticReport.stockId}
                    </span>
                  </h2>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 font-medium border border-slate-700">
                    {diagnosticReport.sector}
                  </span>
                </div>

                <div className="flex items-baseline gap-3 pt-1">
                  <span className={`text-3xl sm:text-4xl font-mono font-black ${
                    diagnosticReport.priceDiff >= 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}>
                    {diagnosticReport.currentPrice.toFixed(2)}
                  </span>
                  <span className={`text-base font-mono font-bold ${
                    diagnosticReport.priceDiff >= 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}>
                    {diagnosticReport.priceDiff >= 0 ? '▲' : '▼'}{Math.abs(diagnosticReport.priceDiff).toFixed(2)} ({diagnosticReport.percentDiff >= 0 ? '+' : ''}{diagnosticReport.percentDiff}%)
                  </span>
                  <span className="text-xs text-slate-400 font-mono">
                    成交量 {diagnosticReport.volume.toLocaleString()} 張
                  </span>
                </div>
              </div>

              {/* Right Quick Nav Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5 text-amber-400" />
                  <span>複製報告文字</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectStockWithMode(diagnosticReport.stockId, 'forecast')}
                  className="px-3 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 text-xs font-bold border border-amber-500/40 flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>隔日多空波段 ➔</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectStockWithMode(diagnosticReport.stockId, 'realtime')}
                  className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-bold border border-emerald-500/40 flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>盤中當沖監控 ➔</span>
                </button>
              </div>
            </div>

            {/* Holding Cost Setting Section */}
            <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-amber-400" />
                  <span className="text-xs sm:text-sm font-bold text-white">
                    個人持股條件設定（可選）：
                  </span>
                  <span className="text-[11px] text-slate-400 hidden sm:inline">
                    輸入買進成本後，AI 自動計算未實現損益與個人化保本防守價
                  </span>
                </div>

                {!isEditingHolding && (
                  <button
                    type="button"
                    onClick={() => setIsEditingHolding(true)}
                    className="text-xs text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{activeItem?.costPrice ? '修改持股條件' : '+ 設定持股成本'}</span>
                  </button>
                )}
              </div>

              {isEditingHolding ? (
                <form onSubmit={handleSaveHolding} className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-1">
                  <div>
                    <label className="text-[10px] text-slate-400 font-mono block mb-1">買進成本價 (元)</label>
                    <input
                      type="number"
                      step="any"
                      value={costInput}
                      onChange={e => setCostInput(e.target.value)}
                      placeholder="例：2200"
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-mono block mb-1">持有張數 (1張=1000股)</label>
                    <input
                      type="number"
                      step="any"
                      value={sharesInput}
                      onChange={e => setSharesInput(e.target.value)}
                      placeholder="例：2"
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 font-mono block mb-1">目標出場價 (元，選填)</label>
                    <input
                      type="number"
                      step="any"
                      value={targetInput}
                      onChange={e => setTargetInput(e.target.value)}
                      placeholder="例：2500"
                      className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono text-xs focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <button
                      type="submit"
                      className="flex-1 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>儲存持股</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingHolding(false)}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg transition-colors"
                    >
                      取消
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400 block">買進成本</span>
                    <strong className="text-white text-sm">
                      {diagnosticReport.costPrice ? `${diagnosticReport.costPrice.toFixed(2)} 元` : '未設定'}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400 block">持有張數</span>
                    <strong className="text-white text-sm">
                      {diagnosticReport.shares ? `${diagnosticReport.shares} 張 (${diagnosticReport.shares * 1000}股)` : '未設定'}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400 block">未實現損益</span>
                    <strong className={`text-sm ${
                      (diagnosticReport.unrealizedPnLPct || 0) >= 0 ? 'text-red-400' : 'text-emerald-400'
                    }`}>
                      {diagnosticReport.unrealizedPnL !== undefined
                        ? `${diagnosticReport.unrealizedPnL >= 0 ? '+' : ''}${diagnosticReport.unrealizedPnL.toLocaleString()} 元`
                        : diagnosticReport.unrealizedPnLPct !== undefined
                        ? `${diagnosticReport.unrealizedPnLPct >= 0 ? '+' : ''}${diagnosticReport.unrealizedPnLPct}%`
                        : '未設定'}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800/80">
                    <span className="text-[10px] text-slate-400 block">持股報酬率</span>
                    <strong className={`text-sm ${
                      (diagnosticReport.unrealizedPnLPct || 0) >= 0 ? 'text-red-400' : 'text-emerald-400'
                    }`}>
                      {diagnosticReport.unrealizedPnLPct !== undefined
                        ? `${diagnosticReport.unrealizedPnLPct >= 0 ? '+' : ''}${diagnosticReport.unrealizedPnLPct}%`
                        : '未設定'}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section 4.2: Health Score & Action Verdict Card */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Health Score Meter */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-amber-400" />
                  <span>AI 持股健康度綜合評分</span>
                </span>
                <span className="text-[10px] font-mono text-slate-500">0 ~ 100 分</span>
              </div>

              <div className="flex items-center justify-center py-2">
                <div className="relative w-36 h-36 rounded-full flex items-center justify-center border-4 border-slate-800 bg-slate-950/70 shadow-inner">
                  <div
                    className="absolute inset-0 rounded-full border-4 transition-all duration-1000"
                    style={{
                      borderColor:
                        diagnosticReport.healthScore >= 75
                          ? '#F87171' // Red (Bullish in Taiwan)
                          : diagnosticReport.healthScore >= 50
                          ? '#F59E0B' // Amber (Neutral)
                          : '#34D399', // Green (Caution/Bearish)
                      clipPath: `inset(0 0 0 0)`
                    }}
                  />
                  <div className="text-center z-10">
                    <span className={`text-4xl font-black font-mono ${
                      diagnosticReport.healthScore >= 75
                        ? 'text-red-400'
                        : diagnosticReport.healthScore >= 50
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }`}>
                      {diagnosticReport.healthScore}
                    </span>
                    <span className="text-xs text-slate-400 block font-semibold mt-0.5">
                      {diagnosticReport.healthScore >= 68
                        ? '多頭健康卓越'
                        : diagnosticReport.healthScore >= 45
                        ? '區間整理穩健'
                        : '弱勢風險偏高'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 5-Factor Score Breakdown */}
              {diagnosticReport.scoreBreakdown && (
                <div className="pt-3 border-t border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                    <span className="flex items-center gap-1">📊 五大量化因子剖析</span>
                    <span className="text-[10px] text-slate-500 font-mono">得分 / 滿分</span>
                  </div>

                  <div className="space-y-1.5 text-[10px]">
                    <div>
                      <div className="flex justify-between text-slate-400 mb-0.5">
                        <span>均線趨勢結構 (MA5/20/60)</span>
                        <span className="font-mono text-slate-200 font-semibold">{diagnosticReport.scoreBreakdown.trendScore} / 30</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, (diagnosticReport.scoreBreakdown.trendScore / 30) * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-slate-400 mb-0.5">
                        <span>技術動能 (KD+RSI+超跌反彈)</span>
                        <span className="font-mono text-slate-200 font-semibold">{diagnosticReport.scoreBreakdown.momentumScore} / 25</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, (diagnosticReport.scoreBreakdown.momentumScore / 25) * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-slate-400 mb-0.5">
                        <span>量價籌碼力道 (真實量比與抗跌)</span>
                        <span className="font-mono text-slate-200 font-semibold">{diagnosticReport.scoreBreakdown.volumeScore} / 20</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, (diagnosticReport.scoreBreakdown.volumeScore / 20) * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-slate-400 mb-0.5">
                        <span>布林通道位階 (%b 波動率)</span>
                        <span className="font-mono text-slate-200 font-semibold">{diagnosticReport.scoreBreakdown.bandScore} / 15</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-purple-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, (diagnosticReport.scoreBreakdown.bandScore / 15) * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-slate-400 mb-0.5">
                        <span>成本安全邊際 (持股盈虧保護)</span>
                        <span className="font-mono text-slate-200 font-semibold">{diagnosticReport.scoreBreakdown.holdingBufferScore} / 10</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-rose-500 rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, (diagnosticReport.scoreBreakdown.holdingBufferScore / 10) * 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="text-[11px] text-slate-400 text-center leading-relaxed pt-1">
                依即時量價、均線排列、KD/RSI、布林帶與個別持股成本動態精準計算。
              </div>
            </div>

            {/* Action Verdict Card (Span 2) */}
            <div className="lg:col-span-2 bg-gradient-to-br from-slate-900 via-slate-900/95 to-slate-950 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>AI 核心持股處置評定 (Action Verdict)</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">
                    產出時間：{diagnosticReport.generatedAt}
                  </span>
                </div>

                <div className="mt-3">
                  <span className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-sm sm:text-base font-black border ${diagnosticReport.verdictColor}`}>
                    {diagnosticReport.verdictLabel}
                  </span>
                </div>

                <p className="text-sm sm:text-base text-slate-200 mt-3 leading-relaxed font-medium">
                  {diagnosticReport.verdictSummary}
                </p>
              </div>

              {/* Tactical Levels Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-800 font-mono text-xs">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block flex items-center gap-1">
                    🛡️ 核心防守價
                  </span>
                  <strong className="text-sm font-bold text-emerald-400">
                    {diagnosticReport.defensePoint.toFixed(2)} 元
                  </strong>
                  <span className="text-[10px] text-slate-500 block truncate">
                    月線生命線關鍵防線
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block flex items-center gap-1">
                    🎯 第一目標價
                  </span>
                  <strong className="text-sm font-bold text-red-400">
                    {diagnosticReport.firstTarget.toFixed(2)} 元
                  </strong>
                  <span className="text-[10px] text-slate-500 block truncate">
                    短線分批減碼點
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block flex items-center gap-1">
                    🚀 波段滿足價
                  </span>
                  <strong className="text-sm font-bold text-amber-400">
                    {diagnosticReport.secondTarget.toFixed(2)} 元
                  </strong>
                  <span className="text-[10px] text-slate-500 block truncate">
                    波段擴展滿足區
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-[10px] text-slate-400 block flex items-center gap-1">
                    ⚖️ 賺賠空間比
                  </span>
                  <strong className="text-sm font-bold text-white">
                    {diagnosticReport.riskRewardRatio}
                  </strong>
                  <span className="text-[10px] text-slate-500 block truncate">
                    潛在獲利 / 風險
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 4.3: 4-Dimension Diagnostic Radar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              <span>四維度 AI 因子診斷拆解</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Dimension 1: Technical Trend */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <span>📈 均線趨勢強度</span>
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    diagnosticReport.technicalTrend.status === 'bullish'
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                      : diagnosticReport.technicalTrend.status === 'bearish'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  }`}>
                    {diagnosticReport.technicalTrend.title}
                  </span>
                </div>
                <p className="text-slate-300 font-mono leading-relaxed">
                  {diagnosticReport.technicalTrend.description}
                </p>
                <div className="text-[11px] text-slate-400 space-y-1 pt-1 border-t border-slate-800/50">
                  <div>• 5日線：{diagnosticReport.technicalTrend.ma5Status}</div>
                  <div>• 20日月線：{diagnosticReport.technicalTrend.ma20Status}</div>
                  <div>• 60日季線：{diagnosticReport.technicalTrend.ma60Status}</div>
                </div>
              </div>

              {/* Dimension 2: Volume and Chips */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <span>📊 成交量能與籌碼配合</span>
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    diagnosticReport.chipVolume.status === 'bullish'
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                      : diagnosticReport.chipVolume.status === 'bearish'
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-slate-800 text-slate-400'
                  }`}>
                    {diagnosticReport.chipVolume.title}
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {diagnosticReport.chipVolume.description}
                </p>
              </div>

              {/* Dimension 3: KD Stochastic Momentum */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <span>⚡ 技術動能 (KD 9,3,3)</span>
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    diagnosticReport.momentumKD.status === 'bullish'
                      ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                      : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  }`}>
                    {diagnosticReport.momentumKD.title}
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {diagnosticReport.momentumKD.description}
                </p>
              </div>

              {/* Dimension 4: Valuation & Industry */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <span>💎 產業評價與本益比</span>
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    {diagnosticReport.valuation.peLevel}
                  </span>
                </div>
                <p className="text-slate-300 leading-relaxed">
                  {diagnosticReport.valuation.evaluationText}
                </p>
              </div>
            </div>
          </div>

          {/* Section 4.4: AI Scenario Action Playbook (處置劇本 SOP) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <span>AI 持股實戰處置劇本 SOP (Action Playbook)</span>
              </h3>
              <span className="text-xs text-slate-500 font-mono">操盤心法與風控SOP</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-red-950/20 border border-red-500/30 space-y-2">
                <span className="text-red-400 font-bold text-sm block flex items-center gap-1.5">
                  <span>🟢 劇本一：突破強攻處置</span>
                </span>
                <p className="text-slate-300 leading-relaxed">
                  {diagnosticReport.scenarios.breakout}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-2">
                <span className="text-emerald-400 font-bold text-sm block flex items-center gap-1.5">
                  <span>🔴 劇本二：拉回防守處置</span>
                </span>
                <p className="text-slate-300 leading-relaxed">
                  {diagnosticReport.scenarios.pullback}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-2">
                <span className="text-amber-400 font-bold text-sm block flex items-center gap-1.5">
                  <span>⚠️ 劇本三：主力出貨警戒</span>
                </span>
                <p className="text-slate-300 leading-relaxed">
                  {diagnosticReport.scenarios.warning}
                </p>
              </div>
            </div>
          </div>
          {/* Section 4.5: Real Official Financials, P/E & Live News */}
          <RealFundamentalsNewsPanel
            fundamentals={quote?.fundamentals}
            news={quote?.news}
            stockName={diagnosticReport.stockName}
            isLoading={isLoading}
          />
        </div>
      )}
    </div>
  );
};
