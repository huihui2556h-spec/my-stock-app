import React, { useState } from 'react';
import { StockHistoryPoint } from '../types';

interface StockChartProps {
  data: StockHistoryPoint[];
  stockName: string;
  stockId: string;
}

export const StockChart: React.FC<StockChartProps> = ({ data, stockName, stockId }) => {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return <div className="text-slate-500 text-sm py-8 text-center">無 K 線圖表數據</div>;
  }

  const chartData = data.slice(-50);
  const minPrice = Math.min(...chartData.map(d => d.low)) * 0.985;
  const maxPrice = Math.max(...chartData.map(d => d.high)) * 1.015;
  const maxVolume = Math.max(...chartData.map(d => d.volume));

  const width = 800;
  const height = 300;
  const paddingBottom = 60;
  const chartHeight = height - paddingBottom;
  const candleWidth = Math.max(3, (width - 40) / chartData.length - 3);

  const getX = (idx: number) => 25 + (idx * ((width - 50) / (chartData.length - 1)));
  const getY = (val: number) => chartHeight - ((val - minPrice) / (maxPrice - minPrice)) * (chartHeight - 20) - 10;
  const getVolY = (vol: number) => height - (vol / maxVolume) * 45;

  const hoveredItem = hoverIndex !== null ? chartData[hoverIndex] : chartData[chartData.length - 1];

  // MA5 and MA20 polyline points
  const ma5Points = chartData
    .map((d, i) => (d.ma5 ? `${getX(i)},${getY(d.ma5)}` : null))
    .filter(Boolean)
    .join(' ');

  const ma20Points = chartData
    .map((d, i) => (d.ma20 ? `${getX(i)},${getY(d.ma20)}` : null))
    .filter(Boolean)
    .join(' ');

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-200">{stockName} ({stockId})</span>
          <span className="text-slate-400">近 50 日量價趨勢</span>
        </div>
        {hoveredItem && (
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-slate-300 bg-slate-950/80 px-3 py-1 rounded-lg border border-slate-800">
            <span>日期: <strong className="text-white">{hoveredItem.date}</strong></span>
            <span>開: <strong className="text-slate-100">{hoveredItem.open.toFixed(2)}</strong></span>
            <span>高: <strong className="text-red-400">{hoveredItem.high.toFixed(2)}</strong></span>
            <span>低: <strong className="text-emerald-400">{hoveredItem.low.toFixed(2)}</strong></span>
            <span>收: <strong className={hoveredItem.close >= hoveredItem.open ? 'text-red-400' : 'text-emerald-400'}>{hoveredItem.close.toFixed(2)}</strong></span>
            <span>量: <strong className="text-amber-400">{(hoveredItem.volume / 1000).toFixed(0)}張</strong></span>
          </div>
        )}
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-sky-400">
            <span className="w-2.5 h-0.5 bg-sky-400 inline-block"></span> 5MA
          </span>
          <span className="inline-flex items-center gap-1 text-amber-400">
            <span className="w-2.5 h-0.5 bg-amber-400 inline-block"></span> 20MA
          </span>
        </div>
      </div>

      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[550px] select-none"
          onMouseLeave={() => setHoverIndex(null)}
        >
          {/* Background grid */}
          {[0, 0.25, 0.5, 0.75, 1].map((pct, idx) => {
            const y = chartHeight - pct * (chartHeight - 20) - 10;
            const priceVal = minPrice + pct * (maxPrice - minPrice);
            return (
              <g key={idx}>
                <line x1="20" y1={y} x2={width - 20} y2={y} stroke="#334155" strokeDasharray="3 3" strokeOpacity="0.4" />
                <text x={width - 15} y={y + 3} fill="#94a3b8" fontSize="9" textAnchor="end" fontFamily="monospace">
                  {priceVal.toFixed(1)}
                </text>
              </g>
            );
          })}

          {/* Volume separator */}
          <line x1="20" y1={chartHeight + 5} x2={width - 20} y2={chartHeight + 5} stroke="#1e293b" />

          {/* Volume bars */}
          {chartData.map((d, i) => {
            const x = getX(i) - candleWidth / 2;
            const volY = getVolY(d.volume);
            const isUp = d.close >= d.open;
            return (
              <rect
                key={`vol-${i}`}
                x={x}
                y={volY}
                width={candleWidth}
                height={height - volY}
                fill={isUp ? '#ef4444' : '#10b981'}
                opacity={hoverIndex === i ? 0.9 : 0.45}
              />
            );
          })}

          {/* Candlesticks */}
          {chartData.map((d, i) => {
            const x = getX(i);
            const openY = getY(d.open);
            const closeY = getY(d.close);
            const highY = getY(d.high);
            const lowY = getY(d.low);
            const isUp = d.close >= d.open;
            const color = isUp ? '#ef4444' : '#10b981';
            const topY = Math.min(openY, closeY);
            const bottomY = Math.max(openY, closeY);
            const barHeight = Math.max(2, bottomY - topY);

            return (
              <g
                key={`candle-${i}`}
                className="cursor-pointer transition-opacity"
                onMouseEnter={() => setHoverIndex(i)}
              >
                {/* Wick */}
                <line x1={x} y1={highY} x2={x} y2={lowY} stroke={color} strokeWidth="1.2" />
                {/* Body */}
                <rect
                  x={x - candleWidth / 2}
                  y={topY}
                  width={candleWidth}
                  height={barHeight}
                  fill={isUp ? '#ef4444' : '#10b981'}
                  stroke={color}
                  strokeWidth="0.8"
                  rx="1"
                />
              </g>
            );
          })}

          {/* MA5 Line */}
          {ma5Points && (
            <polyline
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1.8"
              points={ma5Points}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* MA20 Line */}
          {ma20Points && (
            <polyline
              fill="none"
              stroke="#f59e0b"
              strokeWidth="1.8"
              points={ma20Points}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Crosshair on hover */}
          {hoverIndex !== null && (
            <g pointerEvents="none">
              <line
                x1={getX(hoverIndex)}
                y1={10}
                x2={getX(hoverIndex)}
                y2={height}
                stroke="#94a3b8"
                strokeDasharray="2 2"
                strokeWidth="1"
              />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
};
