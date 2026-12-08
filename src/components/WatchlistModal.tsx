import React, { useState, useEffect } from 'react';
import { X, Search, Star, Trash2, Plus, Sparkles, TrendingUp, Layers, CheckCircle2 } from 'lucide-react';
import { WatchlistItem } from '../types';
import {
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  subscribeWatchlist,
  sanitizeStockId
} from '../services/watchlistService';
import { COMMON_STOCKS, NAME_MAP } from '../data/industryData';
import { getStockMetadata, fetchDailyTopVolumeStocks, DEFAULT_TOP_VOLUME_STOCKS, TopVolumeStock } from '../services/stockService';

interface WatchlistModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectStock?: (stockId: string) => void;
  onTriggerBatchPredict?: (stocks: WatchlistItem[]) => void;
  isPredictingBatch?: boolean;
}

export const WatchlistModal: React.FC<WatchlistModalProps> = ({
  isOpen,
  onClose,
  onSelectStock,
  onTriggerBatchPredict,
  isPredictingBatch = false
}) => {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(getWatchlist());
  const [searchInput, setSearchInput] = useState('');
  const [quickMessage, setQuickMessage] = useState<string | null>(null);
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
    const unsubscribe = subscribeWatchlist(updated => {
      setWatchlist(updated);
    });
    return unsubscribe;
  }, []);

  if (!isOpen) return null;

  const showFeedback = (msg: string) => {
    setQuickMessage(msg);
    setTimeout(() => setQuickMessage(null), 3000);
  };

  const handleAddStock = (code: string) => {
    const clean = sanitizeStockId(code);
    if (!clean) return;

    if (watchlist.some(w => sanitizeStockId(w.stockId) === clean)) {
      showFeedback(`標的 ${clean} 已經在自選股清單中`);
      return;
    }

    const meta = getStockMetadata(clean);
    const updated = addToWatchlist(clean, meta.name, meta.sector);
    setWatchlist(updated);
    setSearchInput('');
    showFeedback(`已將 ${clean} ${meta.name} 加入自選股！`);
  };

  const handleRemoveStock = (e: React.MouseEvent, code: string) => {
    e.stopPropagation();
    const clean = sanitizeStockId(code);
    const updated = removeFromWatchlist(clean);
    setWatchlist(updated);
    showFeedback(`已將 ${clean} 自選股移除`);
  };


  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto p-3 sm:p-4 bg-black/80 backdrop-blur-sm flex justify-center items-start sm:items-center animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] my-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Star className="w-5 h-5 fill-amber-400/20" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>⭐ 使用者自選股管理清單</span>
                <span className="text-xs font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full">
                  {watchlist.length} 檔標的
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                跨頁面即時連動，支援歷史預測績效分析、即時監控與波段方向快速篩選
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Feedback Message Alert */}
        {quickMessage && (
          <div className="mx-4 mt-3 py-2 px-3 rounded-xl bg-indigo-950/80 border border-indigo-500/40 text-xs text-indigo-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{quickMessage}</span>
          </div>
        )}

        {/* Input Add Section */}
        <div className="p-4 border-b border-slate-800 space-y-3 bg-slate-950/50">
          <form
            onSubmit={e => {
              e.preventDefault();
              handleAddStock(searchInput);
            }}
            className="flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                placeholder="輸入代碼或股票名稱新增（例如：2603, 3017, 廣達）"
                className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-slate-700 focus:border-amber-500 rounded-xl text-white text-xs sm:text-sm font-mono placeholder:text-slate-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={!searchInput.trim()}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 transition-colors shrink-0 shadow-lg shadow-amber-950/30"
            >
              <Plus className="w-4 h-4" />
              <span>新增標的</span>
            </button>
          </form>

          {/* Quick Add Top Volume Stocks */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] text-amber-400 font-bold flex items-center gap-1">
              <span>🔥 每日交易量大前五名：</span>
            </span>
            {topVolumeStocks.map(s => {
              const inList = watchlist.some(w => sanitizeStockId(w.stockId) === s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleAddStock(s.id)}
                  disabled={inList}
                  title={`每日成交量：${s.volumeStr}`}
                  className={`text-[11px] px-2.5 py-0.5 rounded-lg font-mono transition-colors flex items-center gap-1.5 ${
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
        </div>

        {/* Watchlist Items Scrollable List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {watchlist.length === 0 ? (
            <div className="py-12 text-center text-slate-500 space-y-2">
              <Star className="w-10 h-10 mx-auto text-slate-600 stroke-[1.5]" />
              <p className="text-sm">目前自選股清單為空</p>
              <p className="text-xs text-slate-600">請由上方輸入代碼或點選熱門標的快速加入</p>
            </div>
          ) : (
            watchlist.map(item => (
              <div
                key={item.stockId}
                onClick={() => {
                  if (onSelectStock) {
                    onSelectStock(item.stockId);
                    onClose();
                  }
                }}
                className="group p-3 bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-amber-500/40 rounded-xl flex items-center justify-between gap-3 cursor-pointer transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 text-xs font-mono font-bold">
                    ★
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm group-hover:text-amber-300 transition-colors">
                        {item.name}
                      </span>
                      <span className="font-mono text-xs text-amber-400/90 font-semibold bg-amber-500/10 px-1.5 py-0.2 rounded">
                        {item.stockId}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                      <span>{item.sector || '台股族群'}</span>
                      <span className="text-slate-600">•</span>
                      <span>加入日期：{item.addedAt}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {onSelectStock && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectStock(item.stockId);
                        onClose();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 text-xs font-semibold border border-indigo-500/30 transition-colors"
                    >
                      載入分析
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={e => handleRemoveStock(e, item.stockId)}
                    title="從自選股移除"
                    className="p-1.5 rounded-lg bg-slate-800/60 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 border border-transparent hover:border-rose-500/30 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-slate-400">
            共 <strong className="text-white font-mono">{watchlist.length}</strong> 檔自選標的
          </div>

          <div className="flex items-center gap-2">
            {onTriggerBatchPredict && (
              <button
                type="button"
                onClick={() => onTriggerBatchPredict(watchlist)}
                disabled={isPredictingBatch || watchlist.length === 0}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-indigo-600 hover:from-amber-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md shadow-indigo-950/30 disabled:opacity-50"
              >
                <Sparkles className={`w-3.5 h-3.5 text-amber-200 ${isPredictingBatch ? 'animate-spin' : ''}`} />
                <span>{isPredictingBatch ? '正在批次生成...' : '一鍵為自選股生成 AI 預測存檔'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold transition-colors"
            >
              完成
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
