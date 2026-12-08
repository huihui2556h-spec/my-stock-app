import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X, Share, ExternalLink, Monitor, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PWAInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);

  useEffect(() => {
    // Detect if inside an iframe
    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    // Check if running in standalone mode (already installed)
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    // Capture native beforeinstallprompt (when available outside iframe)
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowGuide(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleNativeInstall = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setIsInstalled(true);
        }
        setDeferredPrompt(null);
      } catch (err) {
        console.warn('Native prompt failed:', err);
      }
    }
  };

  // If already installed or user dismissed banner, hide completely
  if (isInstalled || dismissed) return null;

  return (
    <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-b border-indigo-500/30 text-slate-200 shadow-md transition-all">
      <div className="max-w-7xl mx-auto px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
          {/* Left Title & Status */}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex-shrink-0">
              <Smartphone className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <span className="font-bold text-white flex items-center gap-1.5 flex-wrap">
                <span>台股 AI 戰情室可安裝為獨立 APP</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-medium">
                  支援 PWA
                </span>
              </span>
              <p className="text-[11px] text-slate-400 hidden sm:block truncate">
                全螢幕獨立視窗、離線模型預載、跨裝置即時同步個人自選股
              </p>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* If native install prompt is supported and ready */}
            {deferredPrompt ? (
              <button
                onClick={handleNativeInstall}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>立即一鍵安裝</span>
              </button>
            ) : (
              /* If in iframe preview, open in dedicated tab where Chrome/Edge allows native 1-click install */
              <a
                href={window.location.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-md shadow-indigo-600/30 transition-all cursor-pointer"
                title="在獨立分頁中開啟，即可使用瀏覽器原生安裝按鈕"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>在獨立分頁開啟（直接安裝）</span>
              </a>
            )}

            {/* Toggle Inline Installation Guide */}
            <button
              onClick={() => setShowGuide(!showGuide)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors cursor-pointer"
            >
              <span>安裝說明</span>
              {showGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {/* Close Banner Button */}
            <button
              onClick={() => setDismissed(true)}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              title="關閉此橫幅"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Inline Expandable Guide (NON-BLOCKING: flows naturally with the page, never covers or freezes screen) */}
        {showGuide && (
          <div className="mt-3 pt-3 border-t border-slate-800/80 text-xs animate-fadeIn">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* PC / Mac Guide */}
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                <div className="font-bold text-white flex items-center gap-1.5 text-xs">
                  <Monitor className="w-3.5 h-3.5 text-indigo-400" />
                  <span>電腦版 (Chrome / Edge / Windows / Mac)</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  在獨立分頁網址列最右側點選「<strong className="text-white">電腦安裝圖示 ⬇️</strong>」，或點選右上角選單「<strong className="text-white">⋮</strong>」➔「<strong className="text-white">安裝 台股AI戰情</strong>」。
                </p>
              </div>

              {/* Android Guide */}
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                <div className="font-bold text-white flex items-center gap-1.5 text-xs">
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Android 手機 (Chrome)</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  點擊瀏覽器右上角選單「<strong className="text-white">⋮</strong>」➔ 點選「<strong className="text-white">安裝應用程式</strong>」或「<strong className="text-white">加到主螢幕</strong>」。
                </p>
              </div>

              {/* iOS Guide */}
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                <div className="font-bold text-white flex items-center gap-1.5 text-xs">
                  <Share className="w-3.5 h-3.5 text-sky-400" />
                  <span>iPhone / iPad (iOS Safari)</span>
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  點擊 Safari 底部工具列中央「<strong className="text-white">分享按鈕</strong>」➔ 滑動點選「<strong className="text-white">加入主畫面</strong>」➔ 點選「新增」。
                </p>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" />
                <span>安裝為 APP 後無需再次輸入網址，點擊桌面捷徑即可秒開看盤！</span>
              </span>
              <button
                onClick={() => setShowGuide(false)}
                className="text-slate-400 hover:text-white underline cursor-pointer"
              >
                收起說明
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
