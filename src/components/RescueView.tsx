import React, { useState, useEffect } from 'react';
import { ArrowLeft, CheckCircle2, AlertCircle, Calculator, Globe2, RefreshCw } from 'lucide-react';
import { fetchRealStockData, fetchDailyTopVolumeStocks, DEFAULT_TOP_VOLUME_STOCKS, TopVolumeStock } from '../services/stockService';
import { StockHistoryPoint, StockQuote } from '../types';

interface RescueViewProps {
  initialStockId?: string;
  onBack: () => void;
}

export const RescueView: React.FC<RescueViewProps> = ({ initialStockId = '2409', onBack }) => {
  const [stockId, setStockId] = useState(initialStockId);
  const [activeStockId, setActiveStockId] = useState(initialStockId);
  const [costPrice, setCostPrice] = useState<number>(45.0);
  const [sharesHeld, setSharesHeld] = useState<number>(5); // 張 (1 張 = 1000 股)
  const [addShares, setAddShares] = useState<number>(5);
  const [quote, setQuote] = useState<StockQuote | null>(null);
  const [history, setHistory] = useState<StockHistoryPoint[]>([]);
  const [sourceName, setSourceName] = useState<string>('奇摩股市');
  const [isLoading, setIsLoading] = useState(false);
  const [topVolumeStocks, setTopVolumeStocks] = useState<TopVolumeStock[]>(DEFAULT_TOP_VOLUME_STOCKS);

  useEffect(() => {
    fetchDailyTopVolumeStocks()
      .then(res => setTopVolumeStocks(res.topEquities))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadData(activeStockId);
  }, [activeStockId]);

  const loadData = async (id: string) => {
    setIsLoading(true);
    try {
      const result = await fetchRealStockData(id);
      setQuote(result.quote);
      setHistory(result.history);
      setSourceName(result.source);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const currPrice = (quote?.currentPrice && !isNaN(quote.currentPrice) && quote.currentPrice > 0)
    ? quote.currentPrice
    : ((history.length > 0 && history[history.length - 1]?.close) || 30.65);
  const recent20 = history.slice(-20);
  const validLows = recent20.map(d => d.low).filter(v => typeof v === 'number' && !isNaN(v) && v > 0);
  const supportPrice = validLows.length > 0 ? Math.min(...validLows) : currPrice * 0.95;
  const validHighs = recent20.map(d => d.high).filter(v => typeof v === 'number' && !isNaN(v) && v > 0);
  const resistancePrice = validHighs.length > 0 ? Math.max(...validHighs) : currPrice * 1.05;

  const safeCostPrice = (!isNaN(costPrice) && costPrice > 0) ? costPrice : currPrice;
  const safeSharesHeld = (!isNaN(sharesHeld) && sharesHeld > 0) ? sharesHeld : 1;
  const safeAddShares = (!isNaN(addShares) && addShares >= 0) ? addShares : 1;

  const totalCost = safeCostPrice * safeSharesHeld * 1000;
  const currentTotalValue = currPrice * safeSharesHeld * 1000;
  const profitLossAmount = currentTotalValue - totalCost;
  const lossPct = safeCostPrice > 0 ? ((currPrice - safeCostPrice) / safeCostPrice) * 100 : 0;
  const isProfit = lossPct >= 0;

  // Dollar-cost average calculations
  const totalVolume = safeSharesHeld + safeAddShares;
  const newCostPrice = totalVolume > 0
    ? ((safeCostPrice * safeSharesHeld) + (currPrice * safeAddShares)) / totalVolume
    : safeCostPrice;
  const costReduction = safeCostPrice - newCostPrice;
  const newLossPct = newCostPrice > 0 ? ((currPrice - newCostPrice) / newCostPrice) * 100 : 0;
  const riskReductionPct = Math.abs(lossPct) - Math.abs(newLossPct);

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
          🆘 拯救套牢診斷艙
        </h1>

        <div className="flex items-center gap-2">
          <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium ${
            quote?.isRealtime !== false
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
          }`}>
            <Globe2 className="w-3.5 h-3.5" />
            <span>{quote?.isRealtime !== false ? '奇摩股市 真實行情連線' : '離線備援數據'}</span>
          </div>
          <button
            onClick={() => loadData(activeStockId)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700 cursor-pointer"
            title="重新連線盤中即時行情"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-amber-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Inputs Grid */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Column 1 */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                請輸入套牢股票代碼：
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={stockId}
                  onChange={e => setStockId(e.target.value.trim())}
                  onKeyDown={e => {
                    if (e.key === 'Enter') setActiveStockId(stockId);
                  }}
                  placeholder="例如：2409、2330、2408、6147"
                  className="flex-1 px-4 py-2.5 bg-slate-950 border border-slate-700 focus:border-rose-500 rounded-xl text-white font-mono focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setActiveStockId(stockId)}
                  className="px-4 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  確認載入
                </button>
              </div>

              {/* Quick Picks from Top Volume Stocks */}
              <div className="flex items-center gap-1.5 flex-wrap pt-1">
                <span className="text-[11px] text-slate-400 font-medium">🔥 每日量大前五名：</span>
                {topVolumeStocks.slice(0, 5).map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setStockId(item.id);
                      setActiveStockId(item.id);
                      if (item.price !== undefined && item.price > 0) {
                        setCostPrice(Number((item.price * 1.15).toFixed(2)));
                      }
                    }}
                    className={`text-[11px] px-2 py-0.5 rounded-lg border font-mono transition-all cursor-pointer ${
                      activeStockId === item.id
                        ? 'bg-rose-500/20 border-rose-500 text-rose-300 font-bold'
                        : 'bg-slate-950/80 border-slate-700 hover:border-slate-500 text-slate-300'
                    }`}
                  >
                    {item.id} {item.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                您的買進持股成本價 (元)：
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                value={costPrice}
                onChange={e => setCostPrice(parseFloat(e.target.value) || 0)}
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 focus:border-rose-500 rounded-xl text-white font-mono focus:outline-none"
              />
            </div>
          </div>

          {/* Column 2 */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1.5">
                持有張數 (張) [1張 = 1,000股，不含股利]：
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={sharesHeld}
                onChange={e => {
                  const val = parseInt(e.target.value) || 1;
                  setSharesHeld(val);
                  setAddShares(val);
                }}
                className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 focus:border-rose-500 rounded-xl text-white font-mono focus:outline-none"
              />
            </div>

            <div className={`p-3 rounded-xl flex items-center justify-between text-xs border ${
              quote && quote.isRealtime === false
                ? 'bg-amber-950/40 border-amber-500/40'
                : 'bg-slate-950/70 border-slate-800'
            }`}>
              <div className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${quote?.isRealtime !== false ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                <span className="text-slate-400">
                  {quote?.isRealtime !== false ? '奇摩即時行情現價：' : '離線備援報價：'}
                </span>
              </div>
              <span className="text-base font-bold font-mono text-white">
                {quote?.name || `台股 ${activeStockId}`}：
                <strong className="text-amber-400 text-lg ml-1 font-mono">
                  {isLoading ? '載入中...' : currPrice.toFixed(2)}
                </strong> 元
              </span>
            </div>

            {quote && quote.isRealtime === false && (
              <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-center justify-between gap-2">
                <span>⚠️ 目前為離線備援數據，請點選重試連線取得盤中報價。</span>
                <button
                  type="button"
                  onClick={() => loadData(activeStockId)}
                  className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 font-semibold shrink-0 cursor-pointer"
                >
                  重試連線
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Stock Diagnosis Status */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          📊 庫存損益現狀診斷 (以奇摩股市最新報價試算)
        </h3>

        {isProfit ? (
          <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-sm flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            <div className="font-bold">
              🎉 帳面目前為獲利狀態！報酬率：+{lossPct.toFixed(2)}%（未實現損益：+${Math.abs(profitLossAmount).toLocaleString()} 元）
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-300 text-sm flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            <div className="font-bold">
              ❌ 目前處於套牢狀態。報酬率：{lossPct.toFixed(2)}% (奇摩現價：{currPrice.toFixed(2)}，持股成本：{costPrice.toFixed(2)}，帳面未實現損益：-${Math.abs(profitLossAmount).toLocaleString()} 元)
            </div>
          </div>
        )}

        {/* Technical Guidance Hint */}
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 leading-relaxed">
          <strong className="text-amber-400">⚠️ 技術面提示（奇摩近20日真實高低點）：</strong>
          近 20 日低點支撐位{' '}
          <strong className="text-emerald-400 font-mono text-sm">{supportPrice.toFixed(2)}</strong> 元
          {' '}｜ 近 20 日高點壓力位{' '}
          <strong className="text-rose-400 font-mono text-sm">{resistancePrice.toFixed(2)}</strong> 元
        </div>
      </div>

      {/* Dollar-Cost Averaging Simulator Slider & Metrics */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-white">
              動態攤平加碼模擬演算
            </h3>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            以奇摩真實現價 {currPrice.toFixed(2)} 元為基準逢低承接試算
          </span>
        </div>

        {/* Slider */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs font-mono">
            <span className="text-slate-400">預計加碼買進張數：</span>
            <span className="text-amber-400 font-bold text-sm">{addShares} 張 ({addShares * 1000} 股)</span>
          </div>
          <input
            type="range"
            min={1}
            max={Math.max(10, sharesHeld * 3)}
            value={addShares}
            onChange={e => setAddShares(parseInt(e.target.value) || 1)}
            className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-800 rounded-lg"
          />
          <div className="flex justify-between text-[11px] text-slate-500 font-mono">
            <span>加碼 1 張</span>
            <span>加碼 {Math.max(10, sharesHeld * 3)} 張</span>
          </div>
        </div>

        {/* 2 Result Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-1">
            <span className="text-xs text-slate-400 font-medium">
              攤平後平均成本價
            </span>
            <div className="text-3xl sm:text-4xl font-black font-mono text-white">
              {newCostPrice.toFixed(2)} <span className="text-sm font-normal text-slate-400">元</span>
            </div>
            <div className="text-xs font-mono font-bold text-emerald-400 pt-1">
              ▼ 成本降低 {costReduction.toFixed(2)} 元 (原成本: {costPrice.toFixed(2)})
            </div>
          </div>

          <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-1">
            <span className="text-xs text-slate-400 font-medium">
              攤平後預估新報酬率
            </span>
            <div className="text-3xl sm:text-4xl font-black font-mono text-amber-400">
              {newLossPct.toFixed(2)}%
            </div>
            <div className="text-xs font-mono font-bold text-emerald-400 pt-1">
              🛡️ 風險縮減 {riskReductionPct.toFixed(2)}% (虧損收斂至現況)
            </div>
          </div>
        </div>

        {/* Strategy Recommendations */}
        <div className="mt-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs text-slate-300 space-y-2">
          <div className="font-bold text-white flex items-center gap-1.5">
            <span>🧭</span>
            <span>解套作戰策略指引：</span>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-slate-400">
            <li>
              <strong>強彈反壓停損點：</strong> 當股價反彈至 20 日壓力位 <span className="text-rose-400 font-mono font-bold">{resistancePrice.toFixed(2)}</span> 元時，若未能帶量突破，建議逢高分批減碼以防二度破底。
            </li>
            <li>
              <strong>防守破線停損點：</strong> 若股價摜破 20 日關鍵支撐 <span className="text-emerald-400 font-mono font-bold">{supportPrice.toFixed(2)}</span> 元，應嚴格暫緩任何加碼攤平動作，避免越攤越平造成資金流動性凍結。
            </li>
            <li>
              <strong>持股資金配置：</strong> 單一檔標的加碼攤平後，不宜超過個人總投資組合之 20% 水位。
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
