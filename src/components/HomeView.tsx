import React, { useState, useEffect } from 'react';
import { AppMode } from '../types';
import { Activity, Compass, Layers, ShieldAlert, BarChart3, TrendingUp, ArrowRight, Sparkles, BookOpen, Scale, Target, Zap, ChevronDown, ChevronUp, Star, Flame } from 'lucide-react';
import { COMMON_STOCKS } from '../data/industryData';
import { fetchDailyTopVolumeStocks, DEFAULT_TOP_VOLUME_STOCKS, TopVolumeStock } from '../services/stockService';

interface HomeViewProps {
  onSelectMode: (mode: AppMode) => void;
  onSelectStock: (stockId: string, targetMode: AppMode) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onSelectMode, onSelectStock }) => {
  const [showRulesDetail, setShowRulesDetail] = useState(true);
  const [topVolumeStocks, setTopVolumeStocks] = useState<TopVolumeStock[]>(DEFAULT_TOP_VOLUME_STOCKS);

  useEffect(() => {
    fetchDailyTopVolumeStocks().then(res => {
      if (res.topEquities && res.topEquities.length > 0) {
        setTopVolumeStocks(res.topEquities.slice(0, 5));
      }
    });
  }, []);

  return (
    <div className="space-y-8 py-4">
      {/* Hero Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>新世代台股量價決策 ＆ 嚴格開獎回測核心</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
          ⚖️ 台股 AI 交易決策與紀律回測系統 Pro
        </h1>
        <p className="text-sm sm:text-base text-slate-300">
          歡迎進入整合式全方位決策系統，精準結合盤中當沖動態支撐壓力、隔日多空方向預測、中長線黃金波段目標、大戶資金輪動及歷史勝率真實覆盤。
        </p>
      </div>

      {/* Quick Select Taiwan Hot Stocks: Top 5 Volume */}
      <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 mb-2.5 font-medium gap-2">
          <span className="flex items-center gap-1.5 text-amber-400 font-bold">
            <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
            <span>🔥 每日交易量大前五名（量大焦點）：</span>
          </span>
          <span className="text-[11px] text-slate-400">點選立即進行多因子隔日方向預估</span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {topVolumeStocks.map((stock, idx) => {
            const info = COMMON_STOCKS[stock.id];
            return (
              <button
                key={stock.id}
                onClick={() => onSelectStock(stock.id, 'forecast')}
                className="group flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-amber-600/20 border border-slate-700/80 hover:border-amber-500/40 text-xs text-slate-200 transition-all hover:scale-105 cursor-pointer shadow-sm"
              >
                <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 font-bold text-[10px] flex items-center justify-center font-mono border border-amber-500/30">
                  {idx + 1}
                </span>
                <span className="font-bold font-mono text-amber-400 text-sm">{stock.id}</span>
                <span className="font-bold text-white">{stock.name || info?.name}</span>
                <span className="text-[10px] font-mono text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded font-medium">
                  {stock.volumeStr}
                </span>
                <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
                  ({stock.sector || info?.sector || '台股'})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2x2 Feature Grid matching original streamlit col_a and col_b */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Module 1: 盤中即時量價 */}
        <div
          onClick={() => onSelectMode('realtime')}
          className="group relative bg-gradient-to-br from-slate-900 to-slate-900/90 border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-6 cursor-pointer transition-all duration-300 hover:shadow-xl hover:shadow-emerald-500/10 hover:-translate-y-1"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-500 group-hover:text-white transition-colors">
              <Activity className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              當沖動態監控
            </span>
          </div>
          <h2 className="text-xl font-bold text-white mt-4 flex items-center gap-2">
            ⚡ 盤中即時量價 (當沖決策中心)
          </h2>
          <p className="text-sm text-slate-400 mt-2 leading-relaxed">
            依據即時量價擴展、盤中均價線 (VWAP) 與高低震幅，AI 即時判定盤中當下是否建議當沖，若適合即給予明確建議買進價、賣出目標價、防守停損價及扣除 0.15% 稅費後之淨利潤精算。
          </p>
          <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-emerald-400 group-hover:translate-x-1 transition-transform">
            <span>進入當沖決策艙</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>

        {/* Module 2: 類群輪動大戶預警 */}
        <div
          onClick={() => onSelectMode('sector')}
          className="group relative bg-gradient-to-br from-slate-900 to-slate-900/90 border border-slate-800 hover:border-indigo-500/50 rounded-2xl p-6 cursor-pointer transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-1"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:bg-indigo-500 group-hover:text-white transition-colors">
              <Layers className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              21大細分子產業
            </span>
          </div>
          <h2 className="text-xl font-bold text-white mt-4 flex items-center gap-2">
            💎 類群輪動大戶預警
          </h2>
          <p className="text-sm text-slate-400 mt-2 leading-relaxed">
            即時計算 PCB-CCL、記憶體、CPO 矽光子、AI 伺服器等 21 大細分產業鏈之「大戶資金流入比率」與「平均漲跌幅」，自動篩選強勢主流族群。
          </p>
          <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-indigo-400 group-hover:translate-x-1 transition-transform">
            <span>探索產業鏈金流</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>

        {/* Module 3: 隔日方向預估 與 未來波段艙門 */}
        <div
          onClick={() => onSelectMode('forecast')}
          className="group relative bg-gradient-to-br from-slate-900 to-slate-900/90 border border-slate-800 hover:border-amber-500/50 rounded-2xl p-6 cursor-pointer transition-all duration-300 hover:shadow-xl hover:shadow-amber-500/10 hover:-translate-y-1"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 group-hover:bg-amber-500 group-hover:text-white transition-colors">
              <Compass className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
              AI 綜合方向預測
            </span>
          </div>
          <h2 className="text-xl font-bold text-white mt-4 flex items-center gap-2">
            🔮 隔日方向預估 與 未來波段艙門
          </h2>
          <p className="text-sm text-slate-400 mt-2 leading-relaxed">
            短線結合 K 線動能、法人籌碼流向與合理標準差，預判隔日多空方向與合理高低價；中長線運用布林通道與黃金分割擴展模型推算目標波段。
          </p>
          <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-amber-400 group-hover:translate-x-1 transition-transform">
            <span>進行多空預測與存檔</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>

        {/* Module 4: 拯救套牢診斷艙 */}
        <div
          onClick={() => onSelectMode('rescue')}
          className="group relative bg-gradient-to-br from-slate-900 to-slate-900/90 border border-slate-800 hover:border-rose-500/50 rounded-2xl p-6 cursor-pointer transition-all duration-300 hover:shadow-xl hover:shadow-rose-500/10 hover:-translate-y-1"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 group-hover:bg-rose-500 group-hover:text-white transition-colors">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
              持股攤平與風險診斷
            </span>
          </div>
          <h2 className="text-xl font-bold text-white mt-4 flex items-center gap-2">
            🆘 拯救套牢診斷艙
          </h2>
          <p className="text-sm text-slate-400 mt-2 leading-relaxed">
            輸入買進持股成本價與張數，精準比對 20 日關鍵支撐與壓力區間，動態模擬加碼攤平後的平均成本、預期新報酬率與風險縮減幅度。
          </p>
          <div className="mt-5 flex items-center gap-1.5 text-xs font-semibold text-rose-400 group-hover:translate-x-1 transition-transform">
            <span>開啟拯救診斷計算機</span>
            <ArrowRight className="w-4 h-4" />
          </div>
        </div>

        {/* Module 5: 自選股與 AI 持股診斷報告 */}
        <div
          onClick={() => onSelectMode('watchlist')}
          className="group relative md:col-span-2 bg-gradient-to-r from-amber-950/20 via-slate-900 to-indigo-950/20 border border-amber-500/30 hover:border-amber-400 rounded-2xl p-6 cursor-pointer transition-all duration-300 hover:shadow-xl hover:shadow-amber-500/10 hover:-translate-y-0.5"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
              <Star className="w-6 h-6 fill-amber-400 group-hover:fill-slate-950" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              專屬獨立分頁
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-3">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                ⭐ 自選追蹤 ＆ AI 持股深度診斷報告
              </h2>
              <p className="text-sm text-slate-300 mt-1.5 leading-relaxed max-w-2xl">
                進入專屬獨立分頁管理自選標的，輸入買進成本價與張數試算未實現損益，並依據均線趨勢、成交量能結構、KD動能與本益比估值產出 0～100 分 AI 健康評分、操盤決策判定與三套實戰 SOP。
              </p>
            </div>
            <div className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500/10 group-hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold shrink-0 self-start sm:self-center transition-colors">
              <span>進入自選診斷專頁</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 📖 AI 量化評分機制與得分規則指南 (SCORING RULES GUIDE) */}
      {/* ===================================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-1.5">
                  <span>📖 AI 量化評分機制與得分規則指南</span>
                </h3>
                <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                  量化判讀核心
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                詳細說明系統中「隔日多空加權得分」、「當沖適合度評分」與「歷史回測開獎判定」之數值定義與演算法邏輯。
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowRulesDetail(!showRulesDetail)}
            className="self-start sm:self-center px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
          >
            <span>{showRulesDetail ? '收合詳細規則' : '展開完整規則'}</span>
            {showRulesDetail ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* 3 Core Scoring Dimensions */}
        <div className="p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Dimension 1: 隔日多空加權得分 */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <Compass className="w-4 h-4 text-amber-400" />
                    <span className="text-sm font-bold text-white">隔日多空加權得分</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded">
                    -100 ～ +100 分
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  應用於「隔日方向預測」與「回測逐日明細」，綜合各勾選指標之多空訊號與權重配比計算得出。
                </p>

                <div className="space-y-2 mt-3 text-xs">
                  <div className="p-2 rounded-lg bg-red-950/30 border border-red-500/30 text-slate-200">
                    <div className="flex items-center justify-between font-bold text-red-400">
                      <span>📈 +25 ～ +100 分</span>
                      <span className="text-[10px] bg-red-500/20 px-1.5 py-0.5 rounded">多頭主導</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      隔日看漲。均線多頭、KD金叉或營收成長顯著，上檔阻力位隨動能同步抬升。
                    </div>
                  </div>

                  <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-slate-200">
                    <div className="flex items-center justify-between font-bold text-emerald-400">
                      <span>📉 -25 ～ -100 分</span>
                      <span className="text-[10px] bg-emerald-500/20 px-1.5 py-0.5 rounded">空方調節</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      隔日看跌。跌破短線防守均線、KD高檔死叉或VIX走高，關鍵支撐位承壓下探。
                    </div>
                  </div>

                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-200">
                    <div className="flex items-center justify-between font-bold text-slate-300">
                      <span>⏳ -24 ～ +24 分</span>
                      <span className="text-[10px] bg-slate-800 px-1.5 py-0.5 rounded">區間震盪</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      多空均衡膠著，無明顯趨勢性單邊行情，股價傾向於支撐與壓力區間內箱型震盪。
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Dimension 2: 盤中當沖適合度評分 */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    <span className="text-sm font-bold text-white">盤中當沖適合度評分</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                    0 ～ 100 分
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  應用於「當沖監控中心」，結合盤中即時量能倍數、VWAP均線站穩度、震幅空間與賺賠比判定。
                </p>

                <div className="space-y-2 mt-3 text-xs">
                  <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-slate-200">
                    <div className="flex items-center justify-between font-bold text-emerald-400">
                      <span>⚡ 80 ～ 100 分</span>
                      <span className="text-[10px] bg-emerald-500/20 px-1.5 py-0.5 rounded">極度適合當沖</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      量能爆發（&gt;1.5x）、高低震幅空間足夠（&gt;2.5%）、賺賠比超過 2:1，給予買賣點建議。
                    </div>
                  </div>

                  <div className="p-2 rounded-lg bg-amber-950/30 border border-amber-500/30 text-slate-200">
                    <div className="flex items-center justify-between font-bold text-amber-400">
                      <span>⚠️ 50 ～ 79 分</span>
                      <span className="text-[10px] bg-amber-500/20 px-1.5 py-0.5 rounded">審慎觀望操作</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      量能或震幅普通，扣除台股當沖稅費（約0.25%）後獲利期望值較窄，建議縮小部位。
                    </div>
                  </div>

                  <div className="p-2 rounded-lg bg-rose-950/30 border border-rose-500/30 text-slate-200">
                    <div className="flex items-center justify-between font-bold text-rose-400">
                      <span>🚫 0 ～ 49 分</span>
                      <span className="text-[10px] bg-rose-500/20 px-1.5 py-0.5 rounded">不建議進場</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      開高走低出貨走勢、嚴重縮量或破線下殺，缺乏安全邊際與獲利空間，強烈建議空手。
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Dimension 3: 歷史回測判定機制 */}
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <Target className="w-4 h-4 text-indigo-400" />
                    <span className="text-sm font-bold text-white">歷史回測開獎判定</span>
                  </div>
                  <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                    Hit / Miss 準則
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                  應用於「每日回測中心」，針對歷史每筆預測逐日對比次日真實日 K 線高低價與收盤價。
                </p>

                <div className="space-y-2 mt-3 text-xs">
                  <div className="p-2 rounded-lg bg-indigo-950/30 border border-indigo-500/30 text-slate-200">
                    <div className="flex items-center justify-between font-bold text-indigo-300">
                      <span>🎯 方向吻合判定</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      當預測得分為正（看漲）且次日真實收盤收紅，或得分為負（看跌）且次日收黑，即判定吻合。
                    </div>
                  </div>

                  <div className="p-2 rounded-lg bg-indigo-950/30 border border-indigo-500/30 text-slate-200">
                    <div className="flex items-center justify-between font-bold text-indigo-300">
                      <span>🛡️ 支撐壓力包絡判定</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      次日市場實際交易的最低價與最高價，完全落入系統演算的動態支撐與壓力合理邊界內。
                    </div>
                  </div>

                  <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-slate-200">
                    <div className="flex items-center justify-between font-bold text-emerald-400">
                      <span>✅ Hit (成功開獎) 條件</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      同時符合方向吻合或在合理的包絡區間內達成預期盈虧比，累計計算為策略實戰勝率（Win Rate %）。
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Deep Formula & Logic Breakdown */}
          {showRulesDetail && (
            <div className="pt-3 border-t border-slate-800 space-y-3 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-bold text-white text-sm">
                <Scale className="w-4 h-4 text-amber-400" />
                <span>AI 多因子加權得分是如何演算出來的？</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-[11px]">
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                  <span className="text-amber-400 font-bold">步驟 1：單項因子多空評分</span>
                  <p className="text-slate-400">
                    各指標即時給予 -1.0 到 +1.0 基礎分（例如：均線多頭 +0.85、KD金叉 +0.80、破線空頭 -0.80）。
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                  <span className="text-amber-400 font-bold">步驟 2：權重歸一化配比</span>
                  <p className="text-slate-400">
                    有效權重 = (各指標權重 / 所選指標權重總和) × 100%，嚴格限制上限 100% 避免過度擬合。
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 space-y-1">
                  <span className="text-amber-400 font-bold">步驟 3：偏斜係數與價位連動</span>
                  <p className="text-slate-400">
                    綜合加權得分作為偏斜係數（Skew Ratio），直接動態推升阻力點或壓低防守支撐點。
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Featured Big Button: 進入 每日真實準確率 回測中心看板 */}
      <div className="pt-2">
        <button
          onClick={() => onSelectMode('backtest')}
          className="w-full relative overflow-hidden group bg-gradient-to-r from-orange-600 via-amber-600 to-rose-600 hover:from-orange-500 hover:to-rose-500 text-white rounded-2xl p-6 sm:p-7 text-left shadow-xl shadow-orange-900/20 transition-all hover:scale-[1.01]"
        >
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-6 h-6 text-amber-200" />
                <span className="text-xl sm:text-2xl font-black">
                  🔮 進入 歷史預測績效分析 ＆ 策略回測中心
                </span>
              </div>
              <p className="text-sm text-amber-100/90 max-w-2xl">
                實戰嚴格驗證：讀取 prediction_history.csv 繪製「AI 得分 vs 隔日實際開盤/收盤價」相關性折線圖、計算 Pearson 相關係數與多因子策略回測。
              </p>
            </div>
            <div className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-black/25 backdrop-blur-sm border border-white/20 text-white font-bold text-sm shrink-0 self-start sm:self-center group-hover:bg-black/35 transition-colors">
              <span>立即檢視真實勝率</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </div>
        </button>
      </div>
    </div>
  );
};
