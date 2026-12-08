import React, { useEffect, useState } from 'react';
import { AppMode, WatchlistItem } from '../types';
import { getTaiwanMarketStatus } from '../services/stockService';
import { Activity, BarChart3, Compass, Home, Layers, ShieldAlert, Star, LogIn, UserCheck } from 'lucide-react';
import { getWatchlist, subscribeWatchlist } from '../services/watchlistService';
import { WatchlistModal } from './WatchlistModal';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  currentMode: AppMode;
  onSelectMode: (mode: AppMode) => void;
  onSelectStock?: (stockId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentMode, onSelectMode, onSelectStock }) => {
  const [marketStatus, setMarketStatus] = useState(getTaiwanMarketStatus());
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>(getWatchlist());
  const [isWatchlistModalOpen, setIsWatchlistModalOpen] = useState(false);
  const { user, login, logout } = useAuth();

  useEffect(() => {
    setWatchlist(getWatchlist());
    const unsub = subscribeWatchlist(updated => {
      setWatchlist(updated);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setMarketStatus(getTaiwanMarketStatus());
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const navItems: { mode: AppMode; label: string; icon: React.ReactNode }[] = [
    { mode: 'home', label: '首頁', icon: <Home className="w-4 h-4" /> },
    { mode: 'watchlist', label: '自選持股診斷', icon: <Star className="w-4 h-4 text-amber-400" /> },
    { mode: 'realtime', label: '盤中即時量價', icon: <Activity className="w-4 h-4 text-emerald-400" /> },
    { mode: 'forecast', label: '隔日方向與波段', icon: <Compass className="w-4 h-4 text-amber-400" /> },
    { mode: 'sector', label: '類群輪動預警', icon: <Layers className="w-4 h-4 text-indigo-400" /> },
    { mode: 'rescue', label: '拯救套牢診斷', icon: <ShieldAlert className="w-4 h-4 text-rose-400" /> },
    { mode: 'backtest', label: '歷史績效與回測', icon: <BarChart3 className="w-4 h-4 text-orange-400" /> },
  ];

  return (
    <header className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          
          {/* Logo & Title */}
          <div
            onClick={() => onSelectMode('home')}
            className="flex items-center gap-3 cursor-pointer group select-none"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-600 flex items-center justify-center text-xl shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              💹
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base sm:text-lg text-white tracking-tight group-hover:text-amber-400 transition-colors">
                  台股 AI 交易助手 Pro
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  修正穩定版
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                多空方向預測 ｜ 艾略特波浪目標 ｜ 紀律嚴格回測
              </p>
            </div>
          </div>

          {/* Right Status & Market Watch & User Account */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectMode('watchlist')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors shadow-sm ${
                currentMode === 'watchlist'
                  ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                  : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/30'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${currentMode === 'watchlist' ? 'fill-slate-950 text-slate-950' : 'fill-amber-400 text-amber-400'}`} />
              <span>自選持股診斷 ({watchlist.length})</span>
            </button>

            {/* Google User Authentication Status */}
            {user ? (
              <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || '用戶'} className="w-5 h-5 rounded-full" />
                ) : (
                  <div className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-[10px] font-bold text-white">
                    {user.displayName?.[0] || 'U'}
                  </div>
                )}
                <span className="font-semibold text-slate-200 hidden sm:inline truncate max-w-[85px]">
                  {user.displayName || '已登入'}
                </span>
                <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="hidden md:inline">雲端同步</span>
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="text-[10px] text-slate-400 hover:text-rose-400 transition-colors ml-1 px-1 py-0.5 rounded hover:bg-slate-700/60"
                  title="登出目前帳號"
                >
                  登出
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={login}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border-indigo-500/40 transition-colors shadow-sm"
                title="登入 Google 帳號以啟用跨裝置自選股雲端儲存"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Google 登入同步</span>
              </button>
            )}

            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono font-medium ${
              marketStatus.isOpen
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-slate-800/80 border-slate-700 text-slate-300'
            }`}>
              <span className={`w-2 h-2 rounded-full ${marketStatus.isOpen ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
              <span className="hidden sm:inline">{marketStatus.isOpen ? '台股盤中即時' : '非交易時段'}</span>
              <span className="text-slate-400">({marketStatus.timeStr})</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-1.5 overflow-x-auto pt-3 pb-1 border-t border-slate-800/60 mt-2.5 text-xs sm:text-sm">
          {navItems.map(item => {
            const isActive = currentMode === item.mode;
            return (
              <button
                key={item.mode}
                onClick={() => onSelectMode(item.mode)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Global Watchlist Modal */}
      <WatchlistModal
        isOpen={isWatchlistModalOpen}
        onClose={() => setIsWatchlistModalOpen(false)}
        onSelectStock={(stockId) => {
          if (onSelectStock) {
            onSelectStock(stockId);
          } else {
            onSelectMode('forecast');
          }
        }}
      />
    </header>
  );
};
