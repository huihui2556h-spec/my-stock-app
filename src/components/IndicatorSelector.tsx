import React, { useState } from 'react';
import { StandardIndicatorKey } from '../types';
import { EXACT_INDICATOR_KEYS, EXACT_INDICATOR_NAMES, INDICATOR_PRESETS, normalizeWeights } from '../services/indicatorEngine';
import {
  Sliders,
  CheckSquare,
  Square,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Sparkles,
  Check,
  Scale,
  Percent,
  Info,
  ShieldAlert
} from 'lucide-react';

interface IndicatorSelectorProps {
  selectedIndicators: StandardIndicatorKey[];
  weights: Record<StandardIndicatorKey, number>;
  onToggleIndicator: (key: StandardIndicatorKey) => void;
  onWeightChange: (key: StandardIndicatorKey, weight: number) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onApplyPreset: (presetId: string) => void;
  onNormalizeWeights: () => void;
  isAutoNormalize?: boolean;
  onToggleAutoNormalize?: (enabled: boolean) => void;
}

const INDICATOR_DETAILS: Record<StandardIndicatorKey, {
  name: string;
  category: string;
  desc: string;
  badge: string;
  defaultWeight: number;
}> = {
  fundamental: {
    name: '基本面',
    category: '價值估值',
    desc: '預估本益比 (Forward P/E) 與產業歷史折溢價安全邊際',
    badge: '估值防守',
    defaultWeight: 25
  },
  eps: {
    name: 'EPS',
    category: '獲利成長',
    desc: '最新每股盈餘年增率 (YoY) 與全年度營收獲利上修爆發力',
    badge: '獲利動能',
    defaultWeight: 25
  },
  news: {
    name: '新聞',
    category: '消息面',
    desc: '外資目標價評等、營收法說與重大資本支出消息市場情緒',
    badge: '市場熱度',
    defaultWeight: 25
  },
  intl_leader: {
    name: '國際龍頭',
    category: '國際連動',
    desc: 'NVIDIA、Apple、費城半導體及台積電 ADR 隔夜聯動',
    badge: '美股巨擘',
    defaultWeight: 20
  },
  oil: {
    name: '油價',
    category: '總體宏觀',
    desc: '國際原油走勢對通膨預期、原物料成本與企業毛利率壓力',
    badge: '原物料成本',
    defaultWeight: 20
  },
  treasury: {
    name: '美債',
    category: '總體宏觀',
    desc: '美債10年期公債殖利率對跨國熱錢流向與科技股折現壓制',
    badge: '殖利率折現',
    defaultWeight: 20
  },
  vix: {
    name: '恐慌指數',
    category: '市場情緒',
    desc: 'VIX 選擇權波動率指數，決定全市場避險係數與動態震幅',
    badge: '避險係數',
    defaultWeight: 30
  },
  ma: {
    name: '均線',
    category: '技術指標',
    desc: 'MA5 / MA20 / MA60 短中期多頭排列助漲或破線均線反壓',
    badge: '多空均線',
    defaultWeight: 25
  },
  bollinger: {
    name: '布林通道',
    category: '技術指標',
    desc: '布林帶狀軌道開口頻寬、上軌超買壓力與下軌超賣支撐',
    badge: '軌道包絡',
    defaultWeight: 20
  },
  kd: {
    name: 'KD指標',
    category: '技術指標',
    desc: 'Stochastic (9,3,3) 隨機指標低檔超賣黃金交叉或超買背離',
    badge: '動能轉折',
    defaultWeight: 25
  }
};

export const IndicatorSelector: React.FC<IndicatorSelectorProps> = ({
  selectedIndicators,
  weights,
  onToggleIndicator,
  onWeightChange,
  onSelectAll,
  onClearAll,
  onApplyPreset,
  onNormalizeWeights,
  isAutoNormalize = false,
  onToggleAutoNormalize
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  // 計算已勾選項目的權重總和
  const totalSelectedWeight = selectedIndicators.reduce(
    (sum, key) => sum + Math.max(0, weights[key] ?? 0),
    0
  );

  // 剩餘可用分配額度 (Max = 100%)
  const remainingBudget = Math.max(0, 100 - totalSelectedWeight);

  // 判斷是否為剛好 100% 完美狀態
  const isPerfectTotal = totalSelectedWeight === 100;

  // 1. UX 防呆檢查：勾選超過 5 項指標，提醒特徵共線與信號稀釋
  const hasTooManyIndicators = selectedIndicators.length > 5;

  // 2. UX 防呆檢查：同時勾選均線 (ma) 與布林通道 (bollinger)，提醒同質性互斥
  const hasCollinearMaBollinger = selectedIndicators.includes('ma') && selectedIndicators.includes('bollinger');

  // 檢查當前配置是否符合任一預設組合
  const matchedPreset = INDICATOR_PRESETS.find(p => {
    if (p.selectedKeys.length !== selectedIndicators.length) return false;
    const sameKeys = p.selectedKeys.every(k => selectedIndicators.includes(k));
    if (!sameKeys) return false;
    return p.selectedKeys.every(k => weights[k] === p.weights[k]);
  });

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl transition-all">
      {/* ===================================================================== */}
      {/* Top Banner Header */}
      {/* ===================================================================== */}
      <div className="p-4 sm:p-5 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border-b border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-white">
                  多選預測指標與權重設定區塊
                </h3>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border font-mono ${
                  hasTooManyIndicators
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                }`}>
                  已選 {selectedIndicators.length} / 10 項 (建議 3～5 項)
                </span>
                {matchedPreset && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    目前套用：{matchedPreset.name.split(' ')[0]}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                拖曳滑桿即時分配權重（總和上限 100%）。各指標依所佔權重比率向 AI 傳遞多因子動態評分。
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center flex-wrap">
            {/* Auto-Normalize Button */}
            <button
              type="button"
              onClick={onNormalizeWeights}
              title="一鍵將目前勾選的指標權重等比例縮放至剛好 100%"
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                isPerfectTotal
                  ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-600/30'
                  : 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 animate-pulse'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>自動歸一化 (100%)</span>
            </button>

            {onToggleAutoNormalize && (
              <button
                type="button"
                onClick={() => onToggleAutoNormalize(!isAutoNormalize)}
                title="啟用後，變更指標或權重時將即時維持 100% 總和"
                className={`px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  isAutoNormalize
                    ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                即時鎖定 100%
              </button>
            )}

            <button
              type="button"
              onClick={onClearAll}
              className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 hover:text-white border border-slate-700 transition-colors"
            >
              重設精簡
            </button>

            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            >
              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Total Weight Budget Progress Meter */}
        <div className="mt-3.5 pt-3 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs mb-1.5 font-mono">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Percent className="w-3.5 h-3.5 text-indigo-400" />
              <span>目前指標權重總和分配：</span>
            </span>
            <div className="flex items-center gap-2">
              {isPerfectTotal ? (
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" />
                  <span>剛好 100% (最佳演算比例)</span>
                </span>
              ) : remainingBudget > 0 ? (
                <span className="text-amber-400 font-bold">
                  已分配 {totalSelectedWeight}% (尚有 {remainingBudget}% 餘額可拖曳)
                </span>
              ) : (
                <span className="text-rose-400 font-bold">
                  已分配 {totalSelectedWeight}%
                </span>
              )}
            </div>
          </div>

          <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800 flex">
            <div
              className={`h-full transition-all duration-300 ${
                isPerfectTotal
                  ? 'bg-gradient-to-r from-emerald-500 to-indigo-500'
                  : totalSelectedWeight > 100
                  ? 'bg-rose-500'
                  : 'bg-amber-500'
              }`}
              style={{ width: `${Math.min(100, totalSelectedWeight)}%` }}
            />
          </div>
        </div>

        {/* ===================================================================== */}
        {/* Preset Packs Toolbar */}
        {/* ===================================================================== */}
        <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 font-medium shrink-0 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>常用指標組合預設：</span>
          </span>

          <div className="flex flex-wrap gap-1.5">
            {INDICATOR_PRESETS.map(preset => {
              const isActive = matchedPreset?.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onApplyPreset(preset.id)}
                  title={`${preset.badge} - ${preset.description}`}
                  className={`px-3 py-1.5 rounded-xl border transition-all text-xs font-semibold flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-indigo-600 text-white border-indigo-400 shadow-md shadow-indigo-600/30 ring-1 ring-indigo-400'
                      : 'bg-slate-950/80 hover:bg-slate-800 text-slate-300 hover:text-white border-slate-700/80'
                  }`}
                >
                  <span>{preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* UX Alerts & Guardrails (防呆與指標建議提示) */}
      {/* ===================================================================== */}
      <div className="px-4 sm:px-5 pt-3 space-y-2">
        {/* 1. 超過 5 項指標提醒 */}
        {hasTooManyIndicators && (
          <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-300 text-xs flex items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>指標數量防呆提示：</strong>已選取 {selectedIndicators.length} 項指標（超過 5 項建議值），容易造成特徵共線與信號稀釋，建議聚焦 3～5 項核心維度。
              </span>
            </div>
            <button
              type="button"
              onClick={() => onApplyPreset('preset_balanced')}
              className="shrink-0 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-[11px] transition-colors"
            >
              一鍵聚焦精簡 (4項)
            </button>
          </div>
        )}

        {/* 2. 均線與布林通道同質性互斥提醒 */}
        {hasCollinearMaBollinger && (
          <div className="p-3 rounded-xl bg-indigo-950/60 border border-indigo-500/40 text-indigo-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-indigo-400 shrink-0" />
              <span>
                <strong>同質性指標互斥提醒：</strong>您同時勾選了「均線」與「布林通道」（布林中軌本質即為 20MA），兩者具高度正相關，建議擇一保留以避免重複加權。
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToggleIndicator('bollinger')}
                className="px-2 py-0.5 rounded bg-indigo-800/80 hover:bg-indigo-700 text-white font-medium text-[11px] transition-colors"
              >
                僅保留均線 (取消布林)
              </button>
              <button
                type="button"
                onClick={() => onToggleIndicator('ma')}
                className="px-2 py-0.5 rounded bg-indigo-800/80 hover:bg-indigo-700 text-white font-medium text-[11px] transition-colors"
              >
                僅保留布林 (取消均線)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 10-Indicator Cards & Sliders Grid */}
      {/* ===================================================================== */}
      {isExpanded && (
        <div className="p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {EXACT_INDICATOR_KEYS.map(key => {
              const isSelected = selectedIndicators.includes(key);
              const detail = INDICATOR_DETAILS[key];
              const curWeight = weights[key] ?? 0;

              // 拖曳上限演算法：不可超過 100% - 其餘已勾選指標總和
              const otherWeightsSum = selectedIndicators
                .filter(k => k !== key)
                .reduce((sum, k) => sum + Math.max(0, weights[k] ?? 0), 0);
              const maxAllowed = Math.max(1, 100 - otherWeightsSum);

              // 檢查該卡片是否處於同質性共線警告狀態
              const isCollinearWarn = hasCollinearMaBollinger && (key === 'ma' || key === 'bollinger');

              return (
                <div
                  key={key}
                  className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                    isSelected
                      ? isCollinearWarn
                        ? 'bg-slate-950 border-amber-500/60 shadow-lg shadow-amber-950/20 ring-1 ring-amber-500/30'
                        : 'bg-slate-950 border-indigo-500/60 shadow-lg shadow-indigo-950/30 ring-1 ring-indigo-500/30'
                      : 'bg-slate-950/40 border-slate-800 opacity-60 hover:opacity-90 hover:border-slate-700'
                  }`}
                >
                  <div>
                    {/* Checkbox Header */}
                    <div
                      onClick={() => onToggleIndicator(key)}
                      className="flex items-start justify-between gap-2 cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-2">
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-indigo-400 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        <span className={`text-sm font-bold ${isSelected ? 'text-white' : 'text-slate-400'}`}>
                          {detail.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        {isCollinearWarn && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                            高度共線
                          </span>
                        )}
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium font-mono ${
                          isSelected ? 'bg-indigo-500/20 text-indigo-300' : 'bg-slate-800 text-slate-500'
                        }`}>
                          {detail.badge}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 mt-2 leading-relaxed line-clamp-2">
                      {detail.desc}
                    </p>
                  </div>

                  {/* Weight Slider if selected */}
                  {isSelected ? (
                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 space-y-1.5">
                      <div className="flex justify-between items-center text-[11px] font-mono">
                        <span className="text-slate-400">目前權重：</span>
                        <div className="flex items-center gap-1.5">
                          <strong className="text-amber-400 text-sm font-black">{curWeight}%</strong>
                          <span className="text-[10px] text-slate-500">(上限 {maxAllowed}%)</span>
                        </div>
                      </div>

                      <input
                        type="range"
                        min="1"
                        max={maxAllowed}
                        step="1"
                        value={Math.min(curWeight, maxAllowed)}
                        onChange={e => {
                          const val = parseInt(e.target.value, 10) || 1;
                          const clamped = Math.min(Math.max(1, val), maxAllowed);
                          onWeightChange(key, clamped);
                        }}
                        className="w-full h-1.5 bg-slate-800 rounded-lg accent-indigo-500 cursor-pointer"
                      />

                      <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono">
                        <span>1%</span>
                        <span>可調空間: {maxAllowed - curWeight}%</span>
                        <span>{maxAllowed}%</span>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleIndicator(key)}
                      className="mt-3 pt-2 text-[11px] text-slate-500 hover:text-indigo-400 text-center w-full transition-colors font-medium border-t border-slate-800/60"
                    >
                      + 點選納入演算
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
