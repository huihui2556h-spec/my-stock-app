import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Search,
  TrendingUp,
  Zap,
  Filter,
  Globe2,
  Sparkles,
  Target,
  Shield,
  Flame,
  ArrowUpRight,
  Award,
  Layers,
  ChevronRight
} from 'lucide-react';
import {
  calculateSectorsFlow,
  fetchBatchQuotes,
  getAllMarketCatchUpPicks,
  getStockMetadata
} from '../services/stockService';
import { SectorFlowItem, SectorStockItem } from '../types';
import { SECTOR_CATEGORIES } from '../data/industryData';

interface SectorViewProps {
  onBack: () => void;
  onSelectStock: (stockId: string) => void;
}

export const SectorView: React.FC<SectorViewProps> = ({ onBack, onSelectStock }) => {
  const [refreshKey, setRefreshKey] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [filterThreshold, setFilterThreshold] = useState<'all' | 'hot' | 'catchup'>('all');
  const [realQuotes, setRealQuotes] = useState<Record<string, any>>({});
  const [isLoadingQuotes, setIsLoadingQuotes] = useState(false);
  const [activeSectorId, setActiveSectorId] = useState<string>('');
  const [stockRoleFilter, setStockRoleFilter] = useState<'all' | 'catchup' | 'leader'>('all');

  // Compute all sector flows with current real-time quotes
  const sectorFlows: SectorFlowItem[] = useMemo(() => {
    return calculateSectorsFlow(realQuotes);
  }, [refreshKey, realQuotes]);

  // Find buy candidates: 資金流入 > 1.2 & 漲跌% > -0.5%
  const buyCandidates = useMemo(() => {
    return sectorFlows.filter(s => s.moneyInflowRatio > 1.2 && s.changePct > -0.5);
  }, [sectorFlows]);

  const defaultBestSector = buyCandidates.length > 0 ? buyCandidates[0] : sectorFlows[0];

  // Active sector being inspected
  const currentSector = useMemo(() => {
    if (activeSectorId) {
      const found = sectorFlows.find(s => s.id === activeSectorId);
      if (found) return found;
    }
    return defaultBestSector;
  }, [sectorFlows, activeSectorId, defaultBestSector]);

  // Market-wide top catch-up picks
  const marketCatchUpPicks: SectorStockItem[] = useMemo(() => {
    return getAllMarketCatchUpPicks(sectorFlows);
  }, [sectorFlows]);

  // Load real quotes whenever current sector changes
  useEffect(() => {
    if (currentSector && currentSector.tickers.length > 0) {
      loadRealQuotesForSector(currentSector.tickers);
    }
  }, [currentSector?.id]);

  const loadRealQuotesForSector = async (tickers: string[]) => {
    setIsLoadingQuotes(true);
    try {
      const quotes = await fetchBatchQuotes(tickers);
      setRealQuotes(prev => ({ ...prev, ...quotes }));
    } catch (e) {
      console.warn('Error loading real sector quotes:', e);
    } finally {
      setIsLoadingQuotes(false);
    }
  };

  // Filter sectors list by search query, category, and threshold
  const filteredSectors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sectorFlows.filter(item => {
      // Category filter
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }

      // Hot filter
      if (filterThreshold === 'hot' && item.moneyInflowRatio < 1.2) {
        return false;
      }
      if (filterThreshold === 'catchup' && (!item.catchUpStocks || item.catchUpStocks.length === 0)) {
        return false;
      }

      // Search query filter (matches sector name, sector ID, or any stock inside)
      if (q) {
        const matchSectorName = item.name.toLowerCase().includes(q) || item.id.toLowerCase().includes(q);
        const matchStock = item.tickers.some(t => {
          const cleanId = t.split('.')[0];
          const meta = getStockMetadata(cleanId);
          return cleanId.toLowerCase().includes(q) || meta.name.toLowerCase().includes(q);
        });
        return matchSectorName || matchStock;
      }

      return true;
    });
  }, [sectorFlows, searchQuery, selectedCategory, filterThreshold]);

  // Constituent stocks for active sector filtered by role (All / Catch-up / Leaders)
  const currentSectorStocks = useMemo(() => {
    if (!currentSector) return [];
    const leaders = currentSector.leaders || [];
    const catchups = currentSector.catchUpStocks || [];
    const all = [...leaders, ...catchups];

    // Add any remaining tickers not in leader/catchup as normal
    const existingIds = new Set(all.map(s => s.stockId));
    currentSector.tickers.forEach(t => {
      const cleanId = t.split('.')[0];
      if (!existingIds.has(cleanId)) {
        const meta = getStockMetadata(cleanId);
        const realQ = realQuotes[t];
        all.push({
          stockId: cleanId,
          symbol: t,
          name: realQ?.name || meta.name,
          sectorId: currentSector.id,
          sectorName: currentSector.name,
          price: realQ?.price || 100,
          changePct: realQ?.percent || 0,
          role: 'normal',
          roleTag: '⚖️ 區間整理股',
          rationale: '在均線區間溫和整理，靜待主力籌碼進一步表態。'
        });
      }
    });

    if (stockRoleFilter === 'catchup') {
      return all.filter(s => s.role === 'catchup');
    }
    if (stockRoleFilter === 'leader') {
      return all.filter(s => s.role === 'leader');
    }
    return all;
  }, [currentSector, stockRoleFilter, realQuotes]);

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
          💎 全市場類股輪動 ＆ 落後補漲偵測儀表板
        </h1>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium">
            <Globe2 className="w-3.5 h-3.5" />
            <span>奇摩股市 即時行情</span>
          </div>
          <button
            onClick={() => {
              setRefreshKey(prev => prev + 1);
              if (currentSector) loadRealQuotesForSector(currentSector.tickers);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-300 font-medium border border-slate-700 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${isLoadingQuotes ? 'animate-spin' : ''}`} />
            <span>重新掃描市場金流</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 1. Macro Category Bar & Universal Search */}
      {/* ========================================================================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wider">
              台股全市場 23 大熱門產業群組分類切換：
            </span>
          </div>

          {/* Quick Search */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="搜尋股票代碼、股名或產業 (如: 3231、散熱、長榮)..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {SECTOR_CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedCategory === cat.id
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
          <span>篩選條件：</span>
          <button
            onClick={() => setFilterThreshold('all')}
            className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
              filterThreshold === 'all'
                ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300 font-bold'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            全部顯示 ({filteredSectors.length} 族群)
          </button>
          <button
            onClick={() => setFilterThreshold('hot')}
            className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
              filterThreshold === 'hot'
                ? 'bg-amber-600/20 border-amber-500 text-amber-300 font-bold'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            🔥 僅看大戶聚焦 (&gt;1.2x)
          </button>
          <button
            onClick={() => setFilterThreshold('catchup')}
            className={`px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors ${
              filterThreshold === 'catchup'
                ? 'bg-rose-600/20 border-rose-500 text-rose-300 font-bold'
                : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            🎯 具備落後補漲潛力
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. 🔥 全市場精選・熱門族群「落後補漲潛力股」焦點推薦雷達 (Catch-Up Radar) */}
      {/* ========================================================================= */}
      <div className="bg-gradient-to-br from-rose-950/40 via-slate-900 to-indigo-950/50 border border-rose-500/30 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-white">
                  🔥 全市場「落後補漲潛力股」精選雷達
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  同族群龍頭已拉開漲幅・低位階具比價外溢動能
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                AI 實時分析同族群中「已經大漲的指標股」vs「尚未大漲的低基期股」，優先標註高賺賠比的潛在補漲標的。
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-rose-400 bg-rose-950/80 px-2.5 py-1 rounded-lg border border-rose-500/30">
            共精選 {marketCatchUpPicks.slice(0, 6).length} 檔強勢族群補漲標的
          </span>
        </div>

        {/* Catch-Up Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {marketCatchUpPicks.slice(0, 6).map((stk, idx) => {
            const isPositive = stk.changePct >= 0;
            return (
              <div
                key={stk.stockId}
                className="bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-rose-500/50 rounded-2xl p-4 transition-all hover:scale-[1.02] shadow-lg flex flex-col justify-between space-y-3"
              >
                <div>
                  {/* Card Header: Stock info & Sector */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-amber-400 text-sm">{stk.stockId}</span>
                        <span className="font-bold text-white text-base">{stk.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold">
                          TOP #{idx + 1}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        所屬族群：<strong className="text-slate-300">{stk.sectorName}</strong>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-base font-black font-mono text-white">
                        {stk.price.toFixed(2)}
                      </div>
                      <div className={`text-xs font-mono font-bold ${isPositive ? 'text-red-400' : 'text-emerald-400'}`}>
                        {isPositive ? '+' : ''}{stk.changePct.toFixed(2)}%
                      </div>
                    </div>
                  </div>

                  {/* Catch-Up Target Ladder */}
                  <div className="mt-3 p-2.5 rounded-xl bg-slate-900/90 border border-slate-800/80 grid grid-cols-2 gap-2 text-xs font-mono">
                    <div>
                      <div className="text-[10px] text-slate-400">預估補漲空間</div>
                      <div className="text-sm font-black text-rose-400 flex items-center gap-0.5">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                        <span>+{stk.catchUpPotentialPct}%</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">目標補漲價 / 防守位</div>
                      <div className="text-xs font-bold text-slate-200">
                        <span className="text-rose-300">{stk.targetPrice?.toFixed(2)}</span> / <span className="text-slate-400">{stk.supportPrice?.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Rationale Snippet */}
                  <div className="mt-2 text-[11px] text-slate-300 leading-snug line-clamp-2">
                    {stk.rationale}
                  </div>
                </div>

                {/* Action button */}
                <button
                  onClick={() => onSelectStock(stk.stockId)}
                  className="w-full py-2 bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 hover:text-white font-bold text-xs rounded-xl border border-rose-500/30 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Target className="w-3.5 h-3.5" />
                  <span>進入 {stk.name} ({stk.stockId}) AI 預測分析</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. 當前選定族群深度剖析：🚀 已漲上去的領頭羊 vs 🔥 尚未大漲的落後補漲股 */}
      {/* ========================================================================= */}
      {currentSector && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl space-y-5">
          {/* Section Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
                  🎯 族群個股量價對照深入分析
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold">
                  {currentSector.tickers.length} 檔成分股涵蓋
                </span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-white flex items-center gap-2.5">
                <span>【{currentSector.name}】</span>
                <span className={`text-base font-bold font-mono ${currentSector.changePct >= 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                  (族群平均 {currentSector.changePct >= 0 ? '+' : ''}{currentSector.changePct.toFixed(2)}%)
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-800 font-mono text-xs">
              <div>
                <div className="text-slate-400">大戶資金流入強度</div>
                <div className="text-base font-bold text-amber-400">
                  {currentSector.moneyInflowRatio.toFixed(2)}x
                </div>
              </div>
              <div className="h-8 w-px bg-slate-800" />
              <div>
                <div className="text-slate-400">已漲領頭羊</div>
                <div className="text-base font-bold text-red-400">
                  {currentSector.leaders?.[0]?.name || '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Sub-Filter Tabs: All vs Catch-up Only vs Leaders Only */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setStockRoleFilter('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  stockRoleFilter === 'all'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                全部族群成分股 ({currentSector.tickers.length})
              </button>
              <button
                onClick={() => setStockRoleFilter('leader')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                  stockRoleFilter === 'leader'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-950 text-amber-400 hover:text-amber-300 border border-slate-800'
                }`}
              >
                <span>🚀 已漲上去的領頭強勢股 ({currentSector.leaders?.length || 0})</span>
              </button>
              <button
                onClick={() => setStockRoleFilter('catchup')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                  stockRoleFilter === 'catchup'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-950 text-rose-400 hover:text-rose-300 border border-slate-800'
                }`}
              >
                <span>🔥 尚未大漲的落後補漲股 ({currentSector.catchUpStocks?.length || 0})</span>
              </button>
            </div>

            <span className="text-xs text-slate-400">
              點擊任一個股卡片即可立即進入預測
            </span>
          </div>

          {/* Stock Cards Grid with detailed role badges */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {currentSectorStocks.map(stk => {
              const isLeader = stk.role === 'leader';
              const isCatchUp = stk.role === 'catchup';
              const isUp = stk.changePct >= 0;

              return (
                <div
                  key={stk.stockId}
                  onClick={() => onSelectStock(stk.stockId)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all hover:scale-[1.02] shadow-md flex flex-col justify-between space-y-3 ${
                    isLeader
                      ? 'bg-gradient-to-b from-amber-950/30 to-slate-950 border-amber-500/40 hover:border-amber-400'
                      : isCatchUp
                      ? 'bg-gradient-to-b from-rose-950/30 to-slate-950 border-rose-500/40 hover:border-rose-400'
                      : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div>
                    {/* Top Tag & Stock Info */}
                    <div className="flex items-center justify-between gap-1 mb-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isLeader
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : isCatchUp
                            ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {stk.roleTag}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {stk.symbol}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <div className="text-base font-bold text-white">
                          {stk.name}
                        </div>
                        <div className="text-xs font-mono text-amber-400 font-bold">
                          {stk.stockId}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-lg font-black font-mono text-white">
                          {isLoadingQuotes ? '...' : stk.price.toFixed(2)}
                        </div>
                        <div className={`text-xs font-mono font-bold ${isUp ? 'text-red-400' : 'text-emerald-400'}`}>
                          {isUp ? '▲' : '▼'} {Math.abs(stk.changePct).toFixed(2)}%
                        </div>
                      </div>
                    </div>

                    {/* Catch-Up Space pill for laggard */}
                    {isCatchUp && (
                      <div className="mt-3 p-2 rounded-xl bg-rose-950/50 border border-rose-500/30 text-xs font-mono">
                        <div className="flex items-center justify-between text-rose-300 font-bold">
                          <span>預估補漲空間:</span>
                          <span className="text-rose-400">+{stk.catchUpPotentialPct}%</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1">
                          <span>目標/防守:</span>
                          <span>{stk.targetPrice?.toFixed(2)} / {stk.supportPrice?.toFixed(2)}</span>
                        </div>
                      </div>
                    )}

                    {/* Leader description */}
                    {isLeader && (
                      <div className="mt-3 p-2 rounded-xl bg-amber-950/40 border border-amber-500/30 text-[11px] text-amber-300">
                        🚀 族群領頭創高引領動能，拉開族群比價天花板。
                      </div>
                    )}

                    {/* Brief rationale */}
                    {stk.rationale && !isLeader && !isCatchUp && (
                      <div className="mt-2 text-[10px] text-slate-400 leading-tight">
                        {stk.rationale}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-indigo-400 font-medium">
                    <span>點擊進入 AI 分析</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. 全市場所有族群金流與代表成分股清單全覽 */}
      {/* ========================================================================= */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-400" />
              <span>全市場 23 大細分產業鏈 大戶金流強度全覽</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              點擊任一產業鏈即可展開詳細檢視「領頭股」與「落後補漲潛力股」。大戶資金流入比率大於 1.2x 代表主力買盤正在快速擴張。
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            顯示 {filteredSectors.length} / {sectorFlows.length} 產業鏈
          </span>
        </div>

        {/* Table View */}
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 font-semibold uppercase tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">排名</th>
                <th className="py-3 px-4">細分產業名稱</th>
                <th className="py-3 px-4 text-right">族群平均漲跌</th>
                <th className="py-3 px-4 text-right">大戶資金流入比率</th>
                <th className="py-3 px-4">🚀 已漲領頭羊</th>
                <th className="py-3 px-4">🔥 推薦落後補漲股</th>
                <th className="py-3 px-4">成分股速覽 (點選查看)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredSectors.map((sec, idx) => {
                const isHighInflow = sec.moneyInflowRatio >= 1.2;
                const isPositive = sec.changePct >= 0;
                const isSelected = currentSector?.id === sec.id;
                const leader = sec.leaders?.[0];
                const topCatchUp = sec.catchUpStocks?.[0];

                return (
                  <tr
                    key={sec.id}
                    onClick={() => setActiveSectorId(sec.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-indigo-950/40 border-l-4 border-indigo-500'
                        : isHighInflow
                        ? 'bg-amber-950/15 hover:bg-slate-800/70'
                        : 'hover:bg-slate-800/60'
                    }`}
                  >
                    <td className="py-3.5 px-4 text-slate-400 font-bold">
                      #{idx + 1}
                    </td>

                    <td className="py-3.5 px-4 font-sans font-bold text-slate-100">
                      <div className="flex items-center gap-1.5">
                        {isHighInflow && <span className="text-amber-400 text-xs">🔥</span>}
                        <span>{sec.name}</span>
                        {isSelected && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-mono">
                            檢視中
                          </span>
                        )}
                      </div>
                    </td>

                    <td className={`py-3.5 px-4 text-right font-bold ${
                      isPositive ? 'text-red-400' : 'text-emerald-400'
                    }`}>
                      {isPositive ? '+' : ''}{sec.changePct.toFixed(2)}%
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <span className={`px-2 py-0.5 rounded font-bold ${
                        isHighInflow
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'text-slate-300'
                      }`}>
                        {sec.moneyInflowRatio.toFixed(2)}x
                      </span>
                    </td>

                    {/* Leader Column */}
                    <td className="py-3.5 px-4 font-sans">
                      {leader ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectStock(leader.stockId);
                          }}
                          className="flex items-center gap-1.5 text-xs text-amber-300 hover:underline"
                        >
                          <span className="font-bold">{leader.name}</span>
                          <span className="font-mono text-[11px] text-slate-400">({leader.stockId})</span>
                          <span className="font-mono text-red-400 font-bold">+{leader.changePct}%</span>
                        </button>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>

                    {/* Catch-up Column */}
                    <td className="py-3.5 px-4 font-sans">
                      {topCatchUp ? (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectStock(topCatchUp.stockId);
                          }}
                          className="flex items-center gap-1.5 text-xs text-rose-300 hover:underline"
                        >
                          <span className="font-bold">{topCatchUp.name}</span>
                          <span className="font-mono text-[11px] text-slate-400">({topCatchUp.stockId})</span>
                          <span className="font-mono font-bold text-rose-400">
                            (空間 +{topCatchUp.catchUpPotentialPct}%)
                          </span>
                        </button>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>

                    {/* Constituent stock ticker pills */}
                    <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {sec.tickers.slice(0, 8).map(t => {
                          const cid = t.split('.')[0];
                          const meta = getStockMetadata(cid);
                          return (
                            <button
                              key={t}
                              onClick={() => onSelectStock(cid)}
                              title={`${meta.name} (${cid})`}
                              className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-indigo-600 text-[10px] text-slate-300 hover:text-white transition-colors"
                            >
                              {meta.name.slice(0, 3)}
                            </button>
                          );
                        })}
                        {sec.tickers.length > 8 && (
                          <span className="text-[10px] text-slate-500 self-center">
                            +{sec.tickers.length - 8}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
