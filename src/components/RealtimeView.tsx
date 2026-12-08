import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Search,
  RefreshCw,
  Zap,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Globe2,
  ShieldAlert,
  Flame,
  Target,
  Scale,
  XCircle,
  Sparkles,
  Layers,
  Cpu,
  Activity,
  Bot
} from 'lucide-react';
import { calculateDayTradingAdvice, fetchRealStockData, getTaiwanMarketStatus, fetchDailyTopVolumeStocks, DEFAULT_TOP_VOLUME_STOCKS, TopVolumeStock } from '../services/stockService';
import { StockChart } from './StockChart';
import { RealFundamentalsNewsPanel } from './RealFundamentalsNewsPanel';
import { StockHistoryPoint, StockQuote } from '../types';
import { DEFAULT_INDICATOR_CONFIGS, evaluateIndicatorsForStock } from '../services/indicatorEngine';

interface RealtimeViewProps {
  initialStockId?: string;
  onBack: () => void;
}

export const RealtimeView: React.FC<RealtimeViewProps> = ({ initialStockId = '2330', onBack }) => {
  const [stockInput, setStockInput] = useState(initialStockId);
  const [activeStockId, setActiveStockId] = useState(initialStockId);
  const [history, setHistory] = useState<StockHistoryPoint[]>([]);
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [sourceName, setSourceName] = useState<string>('奇摩股市');
  const [marketStatus, setMarketStatus] = useState(getTaiwanMarketStatus());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [topVolumeStocks, setTopVolumeStocks] = useState<TopVolumeStock[]>(DEFAULT_TOP_VOLUME_STOCKS);

  useEffect(() => {
    fetchDailyTopVolumeStocks().then(res => {
      if (res.topEquities && res.topEquities.length > 0) {
        setTopVolumeStocks(res.topEquities.slice(0, 5));
      }
    });
  }, []);

  useEffect(() => {
    loadData(activeStockId);
  }, [activeStockId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setMarketStatus(getTaiwanMarketStatus());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const loadData = async (id: string) => {
    setIsRefreshing(true);
    setErrorMessage(null);
    try {
      const result = await fetchRealStockData(id);
      setQuote(result.quote);
      setHistory(result.history);
      setSourceName(result.source);
    } catch (err: any) {
      setErrorMessage(`連線奇摩股市發生異常: ${err.message}`);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (stockInput.trim()) {
      setActiveStockId(stockInput.trim());
    }
  };

  const currPrice = quote ? quote.currentPrice : (history[history.length - 1]?.close || 0);
  const prevClose = quote ? quote.prevClose : (history[history.length - 2]?.close || currPrice);
  const priceDiff = quote ? quote.priceDiff : (currPrice - prevClose);
  const pctDiff = quote ? quote.percentDiff : (prevClose > 0 ? (priceDiff / prevClose) * 100 : 0);
  const isUp = priceDiff >= 0;
  const activeColor = isUp ? '#EF4444' : '#10B981';

  // AI 全自動判定當沖建議（100% 由 AI 進行開盤偵測、10大指標綜合評估與買賣停損點校正，免手動勾選）
  const advice = calculateDayTradingAdvice(history, quote);

  // AI 即時評估該股票 10 大指標因子（含真實官方財報、本益比與即時新聞）
  const evaluatedFactors = evaluateIndicatorsForStock(
    activeStockId,
    quote?.name || activeStockId,
    currPrice,
    history,
    DEFAULT_INDICATOR_CONFIGS,
    quote?.fundamentals,
    quote?.news
  );


  // Styling helpers for suitability verdict
  const isSuitable = advice.suitability === 'SUITABLE';
  const isCaution = advice.suitability === 'CAUTION';
  const isUnsuitable = advice.suitability === 'UNSUITABLE';

  const verdictBgClass = isSuitable
    ? 'from-emerald-950/60 via-slate-900 to-slate-900 border-emerald-500/40 text-emerald-300'
    : isCaution
    ? 'from-amber-950/60 via-slate-900 to-slate-900 border-amber-500/40 text-amber-300'
    : 'from-rose-950/60 via-slate-900 to-slate-900 border-rose-500/40 text-rose-300';

  const badgeColorClass = isSuitable
    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
    : isCaution
    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
    : 'bg-rose-500/20 text-rose-300 border-rose-500/40';

  return (
    <div className="space-y-6 py-2">
      {/* Top Bar with Back Button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold border border-slate-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>⬅️ 返回首頁</span>
        </button>

        <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
          ⚡ 盤中即時量價（當沖決策中心）
        </h1>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium">
            <Globe2 className="w-3.5 h-3.5" />
            <span>奇摩股市 即時連線</span>
          </div>
          <button
            onClick={() => loadData(activeStockId)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-300 font-medium border border-slate-700 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-amber-400' : ''}`} />
            <span>重新連線獲取</span>
          </button>
        </div>
      </div>

      {/* Stock Input Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5">
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={stockInput}
              onChange={e => setStockInput(e.target.value)}
              placeholder="輸入股票代碼（如：2330、2454、2317、6147、5483）"
              className="w-full pl-11 pr-4 py-3 bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl text-white font-mono placeholder:text-slate-500 focus:outline-none transition-colors"
            />
          </div>
          <button
            type="submit"
            className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-indigo-600/20"
          >
            <Zap className="w-4 h-4" />
            <span>連線奇摩股市行情</span>
          </button>
        </form>

        {/* Quick Tickers: Top 5 Volume Stocks */}
        <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-slate-800 text-xs text-slate-400">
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
              className={`px-2.5 py-1 rounded-lg font-mono transition-colors flex items-center gap-1 cursor-pointer ${
                activeStockId === stock.id
                  ? 'bg-indigo-600 text-white font-bold ring-1 ring-indigo-300'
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

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-sm flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Market Status Alert */}
      {marketStatus.isOpen ? (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>🟢 【盤中 AI 動態監控中】奇摩股市真實量價即時連線同步校正</span>
        </div>
      ) : (
        <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-950/40 border border-amber-500/30 text-amber-300 text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          <span>
            🕒 【目前非交易時段】展示奇摩股市最新真實收盤價。現在時間：{marketStatus.timeStr}（台北時間）。
          </span>
        </div>
      )}

      {/* Hero Stock Price Card with Yahoo Taiwan real data */}
      <div
        className="rounded-2xl p-6 sm:p-8 shadow-2xl relative overflow-hidden transition-all"
        style={{
          background: '#1E293B',
          borderLeft: `12px solid ${activeColor}`
        }}
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-white text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2">
              <span>{quote?.name || `台股 ${activeStockId}`}</span>
              <span className="text-slate-400 text-lg font-mono font-normal">
                ({quote?.symbol || `${activeStockId}.TW`})
              </span>
            </div>
            <div className="text-xs text-slate-300 mt-1 font-mono flex flex-wrap gap-3">
              <span>最小跳動點 (Tick): {advice.tick} 元</span>
              {quote && <span>開盤: <strong className="text-white">{quote.open.toFixed(2)}</strong></span>}
              {quote && <span>最高: <strong className="text-red-400">{quote.high.toFixed(2)}</strong></span>}
              {quote && <span>最低: <strong className="text-emerald-400">{quote.low.toFixed(2)}</strong></span>}
              {quote && <span>昨收: <strong className="text-slate-300">{quote.prevClose.toFixed(2)}</strong></span>}
              {quote && <span>成交量: <strong className="text-amber-300">{(quote.volume / 1000).toFixed(0)} 張</strong></span>}
            </div>
          </div>
          <div className="text-xs font-mono text-emerald-400 bg-slate-900/90 px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>數據來源：{sourceName}</span>
          </div>
        </div>

        <div className="flex items-baseline flex-wrap gap-4 mt-4">
          <span
            className="text-6xl sm:text-7xl font-black font-mono leading-none tracking-tight"
            style={{ color: activeColor }}
          >
            {isRefreshing ? '...' : currPrice.toFixed(2)}
          </span>
          <div className="flex flex-col">
            <span
              className="text-2xl sm:text-3xl font-black font-mono"
              style={{ color: activeColor }}
            >
              {isUp ? '▲' : '▼'} {Math.abs(priceDiff).toFixed(2)}
            </span>
            <span
              className="text-lg font-bold font-mono"
              style={{ color: activeColor }}
            >
              ({isUp ? '+' : ''}{pctDiff.toFixed(2)}%)
            </span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 🤖 『AI 全智能開盤策略 ＆ 多因子即時診斷艙』 (100% Autonomous AI Engine) */}
      {/* ========================================================================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {/* Cockpit Header */}
        <div className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400">
              <Bot className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  🤖 AI 全智能開盤策略 ＆ 10大因子即時診斷艙
                </h2>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  全自動 AI 運算・無須手動勾選
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                系統已自動完成開盤狀態偵測（開高／開低／平盤），並即時連動 10 大指標因子全自動調整進出場價位與防守區間。
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-xs font-mono text-indigo-300 bg-indigo-950/60 px-3 py-1.5 rounded-lg border border-indigo-500/30 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
              <span>AI 引擎實時監控中</span>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5 bg-slate-950/40">
          {/* 1. 開盤狀態 AI 自動偵測與情境應對 */}
          <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-800/80">
              <div className="text-xs font-bold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                <TrendingUp className="w-4 h-4 text-amber-400" />
                <span>開盤狀態自動偵測（AI 判定）：</span>
              </div>

              {/* Detected Status Badge */}
              <div className="inline-flex items-center gap-2 text-xs px-3 py-1 rounded-lg bg-slate-950 border border-slate-700 font-mono">
                <span className="text-slate-400">開盤 vs 昨收：</span>
                {advice.detectedOpenRelation === 'GAP_UP' && (
                  <span className="text-emerald-400 font-bold">
                    📈 開高 (+{advice.openGapPct.toFixed(2)}%)
                  </span>
                )}
                {advice.detectedOpenRelation === 'GAP_DOWN' && (
                  <span className="text-sky-400 font-bold">
                    📉 開低 ({advice.openGapPct.toFixed(2)}%)
                  </span>
                )}
                {advice.detectedOpenRelation === 'FLAT' && (
                  <span className="text-amber-300 font-bold">
                    ⚖️ 平盤附近 ({advice.openGapPct.toFixed(2)}%)
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 flex items-center justify-between">
                <span className="text-slate-400">今日開盤價</span>
                <span className="font-mono font-bold text-white text-sm">
                  {quote ? `${quote.open.toFixed(2)} 元` : '—'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 flex items-center justify-between">
                <span className="text-slate-400">昨收基準價</span>
                <span className="font-mono font-bold text-slate-300 text-sm">
                  {quote ? `${quote.prevClose.toFixed(2)} 元` : '—'}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800/80 flex items-center justify-between">
                <span className="text-slate-400">AI 開盤策略判定</span>
                <span className="font-bold text-indigo-300">
                  {advice.strategyName}
                </span>
              </div>
            </div>

            <div className="mt-3 text-xs text-slate-300 bg-slate-950/70 p-3 rounded-lg border border-slate-800/60 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong className="text-white">AI 開盤應對指示：</strong>
                {advice.detectedOpenRelation === 'GAP_UP' && (
                  <> 當天開高跳空，AI 已自動納入「隔日沖解套賣壓」防守邏輯，將買進價微調至開盤價或回測均價附近，避免開盤過度追高被倒貨；上檔目標依真實動能適度擴大。</>
                )}
                {advice.detectedOpenRelation === 'GAP_DOWN' && (
                  <> 當天開低，AI 自動切換為「跌深反彈與防守型」當沖策略，嚴控第一道下檔支撐防線，目標價以回補跳空缺口或回測均價線為主。</>
                )}
                {advice.detectedOpenRelation === 'FLAT' && (
                  <> 當天平盤開出，AI 自動採用「均價線 (VWAP) ＋ 布林通道箱型」高拋低吸策略，鎖定分線區間震盪利潤。</>
                )}
              </span>
            </div>
          </div>

          {/* 2. AI 10大指標因子自主掃描結果矩陣 */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                <Layers className="w-4 h-4 text-indigo-400" />
                <span>AI 10大指標因子自主檢驗矩陣（免手動勾選，全部交由 AI 綜合研判）：</span>
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                已自動納入 10/10 項因子交叉運算
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {evaluatedFactors.map(factor => {
                const isBull = factor.signal === 'bullish';
                const isBear = factor.signal === 'bearish';

                return (
                  <div
                    key={factor.id}
                    className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span className="text-xs font-bold text-white truncate">
                          {factor.name.split(' ')[0]}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-mono ${
                            isBull
                              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                              : isBear
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}
                        >
                          {isBull ? '偏多' : isBear ? '偏空' : '中性'}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-indigo-300 truncate">
                        {factor.currentValueDisplay}
                      </div>
                    </div>

                    <div className="mt-2 pt-2 border-t border-slate-800/80 text-[10px] text-slate-400 line-clamp-2 leading-tight">
                      {factor.impactSummary}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. AI 策略區間自動調校結論 */}
          <div className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-950/40 via-indigo-900/20 to-slate-900 border border-indigo-500/30 text-xs space-y-1.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                <Cpu className="w-4 h-4 text-indigo-400" />
                <span>AI 開盤型態 ＆ 10大因子動態調校結論：</span>
              </span>
              <span className="font-mono text-indigo-200 text-xs">
                AI 因子多空共振評分:{' '}
                <strong className={advice.indicatorCompositeScore >= 0 ? 'text-red-400 font-bold' : 'text-emerald-400 font-bold'}>
                  {advice.indicatorCompositeScore >= 0 ? '+' : ''}{(advice.indicatorCompositeScore * 100).toFixed(0)} 分
                </strong>
              </span>
            </div>
            <p className="text-slate-200 leading-relaxed font-sans">
              {advice.indicatorAdjustmentSummary}
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 盤中當沖適宜度判定中心 (Day Trading Suitability & Decision Center) */}
      {/* ========================================================================= */}
      <div className={`rounded-2xl border p-5 sm:p-6 bg-gradient-to-br shadow-xl ${verdictBgClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl border ${badgeColorClass}`}>
              {isSuitable && <CheckCircle2 className="w-6 h-6 text-emerald-400" />}
              {isCaution && <AlertTriangle className="w-6 h-6 text-amber-400" />}
              {isUnsuitable && <XCircle className="w-6 h-6 text-rose-400" />}
            </div>
            <div>
              <div className="text-xs uppercase tracking-wider text-slate-400 font-bold">
                盤中當下當沖適宜度綜合判定
              </div>
              <div className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
                <span>{advice.suitabilityLabel}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs text-slate-400 font-medium">當沖綜合評分</div>
              <div className="text-2xl font-black font-mono text-white">
                {advice.suitabilityScore} <span className="text-xs text-slate-400 font-normal">/ 100</span>
              </div>
            </div>
            <div className={`px-3 py-1.5 rounded-xl border text-xs font-bold font-mono ${badgeColorClass}`}>
              策略：{advice.strategyName}
            </div>
          </div>
        </div>

        {/* Verdict Explanation and Summary */}
        <div className="mt-4 text-sm text-slate-200 leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-slate-800">
          <div className="font-semibold text-white mb-1 flex items-center gap-2">
            <span>🧠 AI 當沖量價診斷結論：</span>
          </div>
          <p className="text-slate-300">{advice.suitabilitySummary}</p>
        </div>

        {/* 開高 / 開盤跳空即時型態診斷 (Opening Gap Diagnosis) */}
        <div className={`mt-3 p-3.5 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
          advice.gapPattern === 'GAP_UP_STRONG'
            ? 'bg-emerald-950/70 border-emerald-500/40 text-emerald-200'
            : advice.gapPattern === 'GAP_UP_FADE'
            ? 'bg-rose-950/70 border-rose-500/40 text-rose-200'
            : advice.gapPattern === 'GAP_UP_EXTREME'
            ? 'bg-red-950/90 border-red-500/60 text-red-200'
            : advice.gapPattern === 'GAP_DOWN'
            ? 'bg-sky-950/70 border-sky-500/40 text-sky-200'
            : 'bg-slate-950/60 border-slate-800 text-slate-300'
        }`}>
          <div className="flex items-center gap-2">
            <span className="font-bold px-2 py-0.5 rounded text-[11px] font-mono bg-black/40 border border-current">
              {advice.appliedOpenRelation === 'GAP_UP' ? `開高 +${advice.openGapPct.toFixed(2)}%` : advice.appliedOpenRelation === 'GAP_DOWN' ? `開低 ${advice.openGapPct.toFixed(2)}%` : `平盤 ${advice.openGapPct.toFixed(2)}%`}
            </span>
            <span className="font-semibold text-white">開盤型態：</span>
            <span>{advice.gapPatternDesc}</span>
          </div>
          <div className="shrink-0 font-mono text-[11px] text-slate-400">
            開盤價: <strong className="text-white">{quote?.open.toFixed(2) || '—'}</strong> | 昨收: <strong className="text-slate-300">{quote?.prevClose.toFixed(2) || '—'}</strong>
          </div>
        </div>

        {/* 5-Factor Diagnostic Checklist */}
        <div className="mt-4">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>盤中量價即時診斷依據清單</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {advice.suitabilityReasons.map((reason, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800 text-slate-300 flex items-start gap-2"
              >
                <span className="shrink-0">{reason.slice(0, 2)}</span>
                <span className="leading-snug">{reason.slice(2)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 當沖進出場關鍵價格梯隊 (Actionable Price Ladder) */}
      {/* ========================================================================= */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-indigo-400" />
            <span>當沖進出場關鍵價格梯隊 (依據開盤策略與指標動態調整)</span>
          </h2>
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <span>跳動點 (Tick): <strong className="text-white font-mono">{advice.tick}</strong> 元</span>
            <span>|</span>
            <span>盤中均價線 (VWAP): <strong className="text-amber-400 font-mono">{advice.vwap.toFixed(2)}</strong> 元</span>
          </div>
        </div>

        {/* Price Action Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. 建議買進價格 (Suggested Buy Point) */}
          <div
            className={`p-5 rounded-2xl border transition-all ${
              isSuitable
                ? 'bg-blue-950/70 border-blue-500/50 shadow-lg shadow-blue-950/40'
                : isCaution
                ? 'bg-blue-950/40 border-blue-600/30'
                : 'bg-slate-900/80 border-slate-800 opacity-80'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm tracking-wide text-blue-300 flex items-center gap-1.5">
                <span>🔹 建議買進價格 (進場點)</span>
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                分線支撐位
              </span>
            </div>
            <div className="text-4xl sm:text-5xl font-black font-mono my-2 text-blue-400 tracking-tight">
              {advice.buyPoint.toFixed(2)}
            </div>
            <div className="text-xs text-blue-200/90 leading-snug">
              {advice.buyRationale}
            </div>
            <div className="mt-3 pt-3 border-t border-blue-800/40 text-[11px] text-slate-400 flex items-center justify-between font-mono">
              <span>現價差距:</span>
              <span className={currPrice >= advice.buyPoint ? 'text-blue-300' : 'text-slate-300'}>
                {advice.buyPoint < currPrice
                  ? `回踩低吸 -${(currPrice - advice.buyPoint).toFixed(2)} 元`
                  : `現價買進`}
              </span>
            </div>
          </div>

          {/* 2. 建議賣出價格 (Target Sell Price) */}
          <div
            className={`p-5 rounded-2xl border transition-all ${
              isSuitable
                ? 'bg-rose-950/70 border-rose-500/50 shadow-lg shadow-rose-950/40'
                : isCaution
                ? 'bg-rose-950/40 border-rose-600/30'
                : 'bg-slate-900/80 border-slate-800 opacity-80'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm tracking-wide text-rose-300 flex items-center gap-1.5">
                <span>🔴 建議賣出價格 (獲利目標)</span>
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                短線壓力區
              </span>
            </div>
            <div className="text-4xl sm:text-5xl font-black font-mono my-2 text-rose-400 tracking-tight">
              {advice.sellTarget.toFixed(2)}
            </div>
            <div className="text-xs text-rose-200/90 leading-snug">
              {advice.sellRationale}
            </div>
            <div className="mt-3 pt-3 border-t border-rose-800/40 text-[11px] text-slate-400 flex items-center justify-between font-mono">
              <span>預期價差空間:</span>
              <span className="text-rose-300 font-bold">
                +{(advice.sellTarget - advice.buyPoint).toFixed(2)} 元 (+{advice.expectedGrossReturn.toFixed(2)}%)
              </span>
            </div>
          </div>

          {/* 3. 建議防守停損價 (Stop-Loss Defense Price) */}
          <div
            className={`p-5 rounded-2xl border transition-all ${
              isSuitable
                ? 'bg-amber-950/70 border-amber-500/50 shadow-lg shadow-amber-950/40'
                : isCaution
                ? 'bg-amber-950/40 border-amber-600/30'
                : 'bg-slate-900/80 border-slate-800 opacity-80'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm tracking-wide text-amber-300 flex items-center gap-1.5">
                <span>🛡️ 建議防守停損價 (破線撤退)</span>
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                絕對紀律防線
              </span>
            </div>
            <div className="text-4xl sm:text-5xl font-black font-mono my-2 text-amber-400 tracking-tight">
              {advice.stopLossPoint.toFixed(2)}
            </div>
            <div className="text-xs text-amber-200/90 leading-snug">
              {advice.stopLossRationale}
            </div>
            <div className="mt-3 pt-3 border-t border-amber-800/40 text-[11px] text-slate-400 flex items-center justify-between font-mono">
              <span>最大容忍虧損:</span>
              <span className="text-rose-400 font-bold">
                -{((advice.buyPoint - advice.stopLossPoint) / advice.buyPoint * 100).toFixed(2)}% (-{(advice.buyPoint - advice.stopLossPoint).toFixed(2)} 元)
              </span>
            </div>
          </div>
        </div>

        {/* Financial P&L & Friction Cost Card */}
        <div className="mt-4 p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800 pb-2">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-emerald-400" />
              <span>當沖利潤與交易成本精算 (扣除現行台股當沖證交稅 0.15% 與券商手續費)</span>
            </span>
            <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              賺賠比: {advice.riskRewardRatio} : 1
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className="text-[11px] text-slate-400">毛利潤空間 (Gross)</div>
              <div className="text-xl font-black font-mono text-white mt-1">
                +{advice.expectedGrossReturn.toFixed(2)}%
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">買賣點預估價差</div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className="text-[11px] text-slate-400">交易摩擦成本 (Friction)</div>
              <div className="text-xl font-black font-mono text-rose-400 mt-1">
                -{advice.frictionCostPct.toFixed(2)}%
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">當沖稅0.15% + 手續費</div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className="text-[11px] text-slate-400">實收淨獲利率 (Net)</div>
              <div className={`text-xl font-black font-mono mt-1 ${advice.netExpectedReturn >= 0.8 ? 'text-emerald-400' : 'text-amber-400'}`}>
                {advice.netExpectedReturn >= 0 ? '+' : ''}{advice.netExpectedReturn.toFixed(2)}%
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">扣除成本實收淨利</div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800">
              <div className="text-[11px] text-slate-400">盤中高低震幅 (Spread)</div>
              <div className="text-xl font-black font-mono text-indigo-400 mt-1">
                {advice.intradaySpreadPct.toFixed(2)}%
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">今日波動空間裕度</div>
            </div>
          </div>

          {/* Operational Risk Notice */}
          <div className="mt-4 p-3 rounded-xl bg-slate-950/90 border border-amber-500/20 text-xs text-slate-300 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="text-amber-300">台股當沖實戰紀律守則：</strong>
              <span>{advice.riskNotice} 依台股交易機制，現行當沖享有證券交易稅減半（0.15%）優惠，但當沖部位最遲須於 13:20 啟動全數回補沖銷，嚴禁因虧損而不服輸留倉！</span>
            </div>
          </div>
        </div>
      </div>

      {/* Real Official Financials, P/E & Live Stock News */}
      <RealFundamentalsNewsPanel
        fundamentals={quote?.fundamentals}
        news={quote?.news}
        stockName={quote?.name || activeStockId}
        isLoading={isRefreshing}
      />

      {/* Intraday Technical Chart with Real Yahoo Candles */}
      <StockChart
        data={history}
        stockName={quote?.name || `台股 ${activeStockId}`}
        stockId={activeStockId}
      />
    </div>
  );
};
