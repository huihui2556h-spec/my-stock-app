import React from 'react';
import { Newspaper, FileSpreadsheet, ExternalLink, TrendingUp, TrendingDown, Minus, Building2, Calendar } from 'lucide-react';
import { StockFundamentals, StockNewsAnalysis } from '../types';

interface RealFundamentalsNewsPanelProps {
  fundamentals?: StockFundamentals | null;
  news?: StockNewsAnalysis | null;
  stockName?: string;
  isLoading?: boolean;
}

function formatBillionsFromThousands(val?: number | null): string {
  if (val === null || val === undefined || isNaN(val)) return '—';
  // TWSE/TPEx values are in thousands of NTD (千元); 100,000 千元 = 1 億元
  const billions = val / 100000;
  if (Math.abs(billions) >= 100) return `${billions.toFixed(1)} 億元`;
  if (Math.abs(billions) >= 1) return `${billions.toFixed(2)} 億元`;
  return `${Math.round(val).toLocaleString()} 千元`;
}

function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const RealFundamentalsNewsPanel: React.FC<RealFundamentalsNewsPanelProps> = ({
  fundamentals,
  news,
  stockName,
  isLoading = false
}) => {
  const hasFundamentals = Boolean(fundamentals && fundamentals.isLive);
  const hasNews = Boolean(news && news.isLive && news.articles.length > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* 1. Official TWSE / TPEx Real Financials & Valuation Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between space-y-4">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm sm:text-base font-bold text-white">
                真實官方財報與本益比估值
              </h3>
            </div>
            <span className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
              hasFundamentals
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}>
              {hasFundamentals
                ? (fundamentals?.market === 'TPEX' ? '櫃買中心 OpenAPI 官方資料' : '證交所 OpenAPI 官方資料')
                : (isLoading ? '載入官方財報中...' : '尚無官方財報')}
            </span>
          </div>

          {hasFundamentals && fundamentals ? (
            <>
              {/* Key Valuation & EPS Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">官方本益比 (P/E)</div>
                  <div className="text-lg font-black text-amber-400 mt-0.5">
                    {fundamentals.peRatio !== null && fundamentals.peRatio > 0
                      ? `${fundamentals.peRatio.toFixed(2)}x`
                      : '—'}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {fundamentals.peDate || '最新交易日'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">股價淨值比 (P/B)</div>
                  <div className="text-lg font-black text-sky-400 mt-0.5">
                    {fundamentals.pbRatio !== null ? `${fundamentals.pbRatio.toFixed(2)}x` : '—'}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">淨值評價倍數</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">現金殖利率</div>
                  <div className="text-lg font-black text-emerald-400 mt-0.5">
                    {fundamentals.dividendYield !== null ? `${fundamentals.dividendYield.toFixed(2)}%` : '—'}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">官方公告殖利率</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] text-slate-400">基本每股盈餘 (EPS)</div>
                  <div className={`text-lg font-black mt-0.5 ${
                    fundamentals.eps !== null && fundamentals.eps >= 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}>
                    {fundamentals.eps !== null ? `${fundamentals.eps.toFixed(2)} 元` : '—'}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {fundamentals.financialPeriod || '最新季報'}
                  </div>
                </div>
              </div>

              {/* Monthly Revenue & Quarterly Income Statement */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between text-slate-300 font-bold">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                      <span>最新月營收表現</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {fundamentals.monthlyRevenuePeriod || '最新月份'}
                    </span>
                  </div>
                  <div className="space-y-1.5 font-mono text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">當月營收</span>
                      <span className="text-white font-bold">
                        {formatBillionsFromThousands(fundamentals.monthlyRevenue)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">月增率 (MoM)</span>
                      <span className={
                        fundamentals.revenueMoM === null || fundamentals.revenueMoM === undefined
                          ? 'text-slate-400'
                          : fundamentals.revenueMoM >= 0
                          ? 'text-red-400 font-bold'
                          : 'text-emerald-400 font-bold'
                      }>
                        {fundamentals.revenueMoM !== null && fundamentals.revenueMoM !== undefined
                          ? `${fundamentals.revenueMoM >= 0 ? '+' : ''}${fundamentals.revenueMoM.toFixed(2)}%`
                          : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">年增率 (YoY)</span>
                      <span className={
                        fundamentals.revenueYoY === null || fundamentals.revenueYoY === undefined
                          ? 'text-slate-400'
                          : fundamentals.revenueYoY >= 0
                          ? 'text-red-400 font-bold'
                          : 'text-emerald-400 font-bold'
                      }>
                        {fundamentals.revenueYoY !== null && fundamentals.revenueYoY !== undefined
                          ? `${fundamentals.revenueYoY >= 0 ? '+' : ''}${fundamentals.revenueYoY.toFixed(2)}%`
                          : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">累計營收年增率</span>
                      <span className={
                        fundamentals.cumRevenueYoY === null || fundamentals.cumRevenueYoY === undefined
                          ? 'text-slate-400'
                          : fundamentals.cumRevenueYoY >= 0
                          ? 'text-red-400 font-bold'
                          : 'text-emerald-400 font-bold'
                      }>
                        {fundamentals.cumRevenueYoY !== null && fundamentals.cumRevenueYoY !== undefined
                          ? `${fundamentals.cumRevenueYoY >= 0 ? '+' : ''}${fundamentals.cumRevenueYoY.toFixed(2)}%`
                          : '—'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between text-slate-300 font-bold">
                    <span className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-amber-400" />
                      <span>累計損益表摘要</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {fundamentals.financialPeriod || '最新財報'}
                    </span>
                  </div>
                  <div className="space-y-1.5 font-mono text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">營業收入</span>
                      <span className="text-white font-bold">
                        {formatBillionsFromThousands(fundamentals.revenue)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">營業利益</span>
                      <span className={
                        fundamentals.operatingIncome !== null && fundamentals.operatingIncome !== undefined && fundamentals.operatingIncome < 0
                          ? 'text-emerald-400 font-bold'
                          : 'text-slate-200 font-bold'
                      }>
                        {formatBillionsFromThousands(fundamentals.operatingIncome)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">稅後淨利</span>
                      <span className={
                        fundamentals.netIncome !== null && fundamentals.netIncome !== undefined && fundamentals.netIncome < 0
                          ? 'text-emerald-400 font-bold'
                          : 'text-red-400 font-bold'
                      }>
                        {formatBillionsFromThousands(fundamentals.netIncome)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">資料來源</span>
                      <span className="text-emerald-400">
                        {fundamentals.market === 'TPEX' ? '櫃買中心公開資訊' : '證交所公開資訊'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400 bg-slate-950/60 rounded-xl border border-slate-800/80 px-4">
              {isLoading
                ? '正在連線臺灣證券交易所／櫃買中心 OpenAPI 抓取最新財報與本益比...'
                : `${stockName || '此標的'} 目前查無上市櫃公司財報與本益比（ETF、權證或剛掛牌標的不適用一般財報）。`}
            </div>
          )}
        </div>
      </div>

      {/* 2. Real Live Taiwan Stock News & Sentiment Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between space-y-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Newspaper className="w-4 h-4 text-sky-400" />
              <h3 className="text-sm sm:text-base font-bold text-white">
                即時個股新聞與輿情判讀
              </h3>
            </div>

            {hasNews && news ? (
              <div className="flex items-center gap-2 text-[11px] font-mono">
                <span className={`px-2 py-0.5 rounded font-bold border ${
                  news.signal === 'bullish'
                    ? 'bg-red-500/15 text-red-400 border-red-500/30'
                    : news.signal === 'bearish'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}>
                  輿情 {news.sentimentScore} 分
                </span>
                <span className="text-slate-400">
                  多 {news.bullishCount} / 空 {news.bearishCount} / 中 {news.neutralCount}
                </span>
              </div>
            ) : (
              <span className="text-[11px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                {isLoading ? '抓取最新新聞中...' : 'Google 財經新聞'}
              </span>
            )}
          </div>

          {hasNews && news ? (
            <>
              <div className="text-xs text-slate-300 bg-slate-950/70 px-3 py-2 rounded-lg border border-slate-800/80">
                {news.summary}
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {news.articles.slice(0, 6).map((article, idx) => {
                  const safeLink = isSafeExternalUrl(article.link);
                  return (
                    <div
                      key={`${article.pubDate}_${idx}`}
                      className="p-2.5 rounded-xl bg-slate-950/80 hover:bg-slate-800/70 border border-slate-800/80 transition-colors flex items-start justify-between gap-2.5"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        {safeLink ? (
                          <a
                            href={article.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-semibold text-slate-100 hover:text-amber-300 leading-snug line-clamp-2 inline-flex items-start gap-1 transition-colors"
                          >
                            <span>{article.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0 mt-0.5 text-slate-500" />
                          </a>
                        ) : (
                          <div className="text-xs font-semibold text-slate-100 leading-snug line-clamp-2">
                            {article.title}
                          </div>
                        )}
                        <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono">
                          <span className="text-slate-400">{article.source}</span>
                          <span>•</span>
                          <span>{article.pubDate}</span>
                        </div>
                      </div>

                      <span className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center gap-0.5 border ${
                        article.sentiment === 'bullish'
                          ? 'bg-red-500/15 text-red-400 border-red-500/30'
                          : article.sentiment === 'bearish'
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}>
                        {article.sentiment === 'bullish' && <TrendingUp className="w-2.5 h-2.5" />}
                        {article.sentiment === 'bearish' && <TrendingDown className="w-2.5 h-2.5" />}
                        {article.sentiment === 'neutral' && <Minus className="w-2.5 h-2.5" />}
                        <span>
                          {article.sentiment === 'bullish' ? '偏多' : article.sentiment === 'bearish' ? '偏空' : '中性'}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="py-10 text-center text-xs text-slate-400 bg-slate-950/60 rounded-xl border border-slate-800/80 px-4">
              {isLoading
                ? '正在連線抓取最新台股財經新聞動態...'
                : '暫時查無即時新聞資料，請稍後點擊重新連線。'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
