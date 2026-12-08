import React, { useState, useEffect } from 'react';
import { AppMode } from './types';
import { Navbar } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { RealtimeView } from './components/RealtimeView';
import { ForecastView } from './components/ForecastView';
import { SectorView } from './components/SectorView';
import { RescueView } from './components/RescueView';
import { BacktestView } from './components/BacktestView';
import { WatchlistView } from './components/WatchlistView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { PWAInstallPrompt } from './components/PWAInstallPrompt';

const VALID_MODES: AppMode[] = ['home', 'watchlist', 'realtime', 'forecast', 'sector', 'rescue', 'backtest'];

function getInitialMode(): AppMode {
  const hash = window.location.hash.replace('#', '') as AppMode;
  if (VALID_MODES.includes(hash)) {
    return hash;
  }
  return 'home';
}

export const App: React.FC = () => {
  const [currentMode, setCurrentMode] = useState<AppMode>(getInitialMode);
  const [selectedStockId, setSelectedStockId] = useState<string>('2330');

  // Synchronize state with browser hash
  useEffect(() => {
    const handleHashChange = () => {
      const mode = getInitialMode();
      setCurrentMode(mode);
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleSelectStockWithMode = (stockId: string, mode: AppMode = 'forecast') => {
    setSelectedStockId(stockId);
    setCurrentMode(mode);
    window.location.hash = mode;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateMode = (mode: AppMode) => {
    setCurrentMode(mode);
    window.location.hash = mode;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <AuthProvider>
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-600 selection:text-white">
        {/* PWA App Install Banner */}
        <PWAInstallPrompt />

        {/* Top Navbar */}
        <Navbar
          currentMode={currentMode}
          onSelectMode={handleNavigateMode}
          onSelectStock={(stockId) => handleSelectStockWithMode(stockId, 'forecast')}
        />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <ErrorBoundary onReset={() => handleNavigateMode('home')}>
          {currentMode === 'home' && (
            <HomeView
              onSelectMode={handleNavigateMode}
              onSelectStock={handleSelectStockWithMode}
            />
          )}

          {currentMode === 'watchlist' && (
            <WatchlistView
              initialStockId={selectedStockId}
              onBack={() => handleNavigateMode('home')}
              onSelectStockWithMode={(stockId, mode) => handleSelectStockWithMode(stockId, mode)}
            />
          )}

          {currentMode === 'realtime' && (
            <RealtimeView
              initialStockId={selectedStockId}
              onBack={() => handleNavigateMode('home')}
            />
          )}

          {currentMode === 'forecast' && (
            <ForecastView
              initialStockId={selectedStockId}
              onBack={() => handleNavigateMode('home')}
              onNavigateToBacktest={() => handleNavigateMode('backtest')}
            />
          )}

          {currentMode === 'sector' && (
            <SectorView
              onBack={() => handleNavigateMode('home')}
              onSelectStock={(id) => handleSelectStockWithMode(id, 'forecast')}
            />
          )}

          {currentMode === 'rescue' && (
            <RescueView
              initialStockId={selectedStockId}
              onBack={() => handleNavigateMode('home')}
            />
          )}

          {currentMode === 'backtest' && (
            <BacktestView
              initialStockId={selectedStockId}
              onBack={() => handleNavigateMode('home')}
            />
          )}
        </ErrorBoundary>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-900 bg-slate-950/80 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 space-y-2">
          <p className="font-medium text-slate-400">
            台股 AI 交易決策與紀律回測系統 Pro &copy; {new Date().getFullYear()}
          </p>
          <p className="text-[11px] text-slate-600 max-w-3xl mx-auto">
            免責聲明：本系統所有演算法推估之支撐壓力位、多空方向與波段滿足區間均基於歷史統計模型與波動率演算，僅供交易紀律與技術研討參考，不構成任何個別證券之投資推薦或買賣邀約。投資人應獨立判斷並自負投資風險。
          </p>
        </div>
      </footer>
    </div>
    </AuthProvider>
  );
};

export default App;
