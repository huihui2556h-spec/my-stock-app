import React, { useState } from 'react';
import { StockHistoryPoint } from '../types';

interface BollingerWaveChartProps {
  data: StockHistoryPoint[];
  stockName: string;
  stockId: string;
  waveLow: number;
  waveHigh: number;
  waveLowDate: string;
  waveHighDate: string;
}

export const BollingerWaveChart: React.FC<BollingerWaveChartProps> = ({
  data,
  stockName,
  stockId,
  waveLow,
  waveHigh,
  waveLowDate,
  waveHighDate
}) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return <div className="text-slate-500 text-sm py-8 text-center">無布林通道圖表數據</div>;
  }

  const plotData = data.slice(-100);

  // Find min and max for scaling
  const allValues = plotData.flatMap(d => [
    d.close,
    d.bbUpper || d.close,
    d.bbLower || d.close
  ]);
  const minVal = Math.min(...allValues) * 0.97;
  const maxVal = Math.max(...allValues) * 1.03;

  const width = 850;
  const height = 360;
  const padLeft = 45;
  const padRight = 35;
  const padTop = 30;
  const padBottom = 40;

  const getX = (idx: number) => padLeft + (idx * ((width - padLeft - padRight) / (plotData.length - 1)));
  const getY = (val: number) => height - padBottom - ((val - minVal) / (maxVal - minVal)) * (height - padTop - padBottom);

  // Close price polyline
  const closePoints = plotData.map((d, i) => `${getX(i)},${getY(d.close)}`).join(' ');

  // BB MA polyline
  const bbMaPoints = plotData
    .map((d, i) => (d.ma20 ? `${getX(i)},${getY(d.ma20)}` : null))
    .filter(Boolean)
    .join(' ');

  // BB Upper polyline
  const bbUpperPoints = plotData
    .map((d, i) => (d.bbUpper ? `${getX(i)},${getY(d.bbUpper)}` : null))
    .filter(Boolean)
    .join(' ');

  // BB Lower polyline
  const bbLowerPoints = plotData
    .map((d, i) => (d.bbLower ? `${getX(i)},${getY(d.bbLower)}` : null))
    .filter(Boolean)
    .join(' ');

  // Indices for min and max
  const minIndex = plotData.findIndex(d => d.date === waveLowDate || d.close === waveLow);
  const maxIndex = plotData.findIndex(d => d.date === waveHighDate || d.close === waveHigh);

  const minPointX = minIndex >= 0 ? getX(minIndex) : getX(0);
  const minPointY = minIndex >= 0 ? getY(plotData[minIndex].close) : getY(waveLow);

  const maxPointX = maxIndex >= 0 ? getX(maxIndex) : getX(plotData.length - 1);
  const maxPointY = maxIndex >= 0 ? getY(plotData[maxIndex].close) : getY(waveHigh);

  const hoveredItem = hoverIndex !== null ? plotData[hoverIndex] : null;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-2xl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span>📈</span> {stockName} ({stockId}) 布林通道與艾略特波浪軌道儀表板
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            100 日波段趨勢、黃金分割轉折點與動態布林通道寬度
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-slate-200">
            <span className="w-3 h-0.5 bg-slate-300 inline-block"></span>
            <span>收盤價</span>
          </div>
          <div className="flex items-center gap-1.5 text-blue-400">
            <span className="w-3 h-0.5 border-t border-dashed border-blue-400 inline-block"></span>
            <span>布林中軌 (20 MA)</span>
          </div>
          <div className="flex items-center gap-1.5 text-red-400">
            <span className="w-3 h-0.5 bg-red-500/80 inline-block"></span>
            <span>上軌 (+2 Std) 超買壓力</span>
          </div>
          <div className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-3 h-0.5 bg-emerald-500/80 inline-block"></span>
            <span>下軌 (-2 Std) 超賣支撐</span>
          </div>
          <div className="flex items-center gap-1.5 text-amber-400">
            <span className="w-3 h-0.5 border-t-2 border-dotted border-amber-400 inline-block"></span>
            <span>多空轉換向量</span>
          </div>
        </div>
      </div>

      {hoveredItem && (
        <div className="mb-2 bg-slate-950/70 border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-mono flex flex-wrap gap-4 text-slate-300">
          <span>日期: <strong className="text-white">{hoveredItem.date}</strong></span>
          <span>收盤: <strong className="text-amber-400">{hoveredItem.close.toFixed(2)}</strong></span>
          {hoveredItem.ma20 && <span>中軌: <strong className="text-blue-400">{hoveredItem.ma20.toFixed(2)}</strong></span>}
          {hoveredItem.bbUpper && <span>上軌: <strong className="text-red-400">{hoveredItem.bbUpper.toFixed(2)}</strong></span>}
          {hoveredItem.bbLower && <span>下軌: <strong className="text-emerald-400">{hoveredItem.bbLower.toFixed(2)}</strong></span>}
        </div>
      )}

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[650px] select-none"
          onMouseLeave={() => setHoverIndex(null)}
        >
          {/* Grid lines and price labels */}
          {[0, 0.2, 0.4, 0.6, 0.8, 1.0].map((pct, idx) => {
            const y = height - padBottom - pct * (height - padTop - padBottom);
            const price = minVal + pct * (maxVal - minVal);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="#334155"
                  strokeDasharray="2 3"
                  strokeOpacity="0.45"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3}
                  fill="#94a3b8"
                  fontSize="10"
                  textAnchor="end"
                  fontFamily="monospace"
                >
                  {price.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Date ticks on X axis */}
          {[0, 24, 49, 74, 99].map(idx => {
            if (!plotData[idx]) return null;
            const x = getX(idx);
            return (
              <g key={`x-${idx}`}>
                <line x1={x} y1={height - padBottom} x2={x} y2={height - padBottom + 4} stroke="#475569" />
                <text
                  x={x}
                  y={height - padBottom + 16}
                  fill="#94a3b8"
                  fontSize="9"
                  textAnchor="middle"
                  fontFamily="monospace"
                >
                  {plotData[idx].date.slice(5)}
                </text>
              </g>
            );
          })}

          {/* Bollinger Band Upper (+2 Std) */}
          {bbUpperPoints && (
            <polyline
              fill="none"
              stroke="#ef4444"
              strokeWidth="1.5"
              strokeOpacity="0.75"
              points={bbUpperPoints}
            />
          )}

          {/* Bollinger Band Lower (-2 Std) */}
          {bbLowerPoints && (
            <polyline
              fill="none"
              stroke="#10b981"
              strokeWidth="1.5"
              strokeOpacity="0.75"
              points={bbLowerPoints}
            />
          )}

          {/* Bollinger MA20 (Dashed) */}
          {bbMaPoints && (
            <polyline
              fill="none"
              stroke="#3b82f6"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              points={bbMaPoints}
            />
          )}

          {/* Close Price Line */}
          <polyline
            fill="none"
            stroke="#e2e8f0"
            strokeWidth="2.2"
            points={closePoints}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Elliott Wave Vector Line between waveLow and waveHigh */}
          <line
            x1={minPointX}
            y1={minPointY}
            x2={maxPointX}
            y2={maxPointY}
            stroke="#f59e0b"
            strokeWidth="2"
            strokeDasharray="3 3"
          />

          {/* Wave Low Marker (Green Triangle pointing up) */}
          <g transform={`translate(${minPointX}, ${minPointY})`} className="cursor-pointer">
            <polygon points="0,-12 8,4 -8,4" fill="#10b981" stroke="#059669" strokeWidth="1" />
            <text x="0" y="16" fill="#10b981" fontSize="9" fontWeight="bold" textAnchor="middle">
              築底 {waveLow.toFixed(1)}
            </text>
          </g>

          {/* Wave High Marker (Red Triangle pointing down) */}
          <g transform={`translate(${maxPointX}, ${maxPointY})`} className="cursor-pointer">
            <polygon points="0,12 8,-4 -8,-4" fill="#ef4444" stroke="#dc2626" strokeWidth="1" />
            <text x="0" y="-8" fill="#ef4444" fontSize="9" fontWeight="bold" textAnchor="middle">
              波段高點 {waveHigh.toFixed(1)}
            </text>
          </g>

          {/* Hover interactive overlay */}
          {plotData.map((_, i) => (
            <rect
              key={`overlay-${i}`}
              x={getX(i) - (width / plotData.length) / 2}
              y={padTop}
              width={width / plotData.length}
              height={height - padTop - padBottom}
              fill="transparent"
              onMouseEnter={() => setHoverIndex(i)}
            />
          ))}

          {/* Crosshair indicator */}
          {hoverIndex !== null && (
            <g pointerEvents="none">
              <line
                x1={getX(hoverIndex)}
                y1={padTop}
                x2={getX(hoverIndex)}
                y2={height - padBottom}
                stroke="#64748b"
                strokeDasharray="2 2"
              />
              <circle
                cx={getX(hoverIndex)}
                cy={getY(plotData[hoverIndex].close)}
                r="4.5"
                fill="#f59e0b"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};
