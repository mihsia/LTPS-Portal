import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'inline';
  onInstalled?: () => void;
}

export function PWAInstallButton({
  variant = 'sidebar',
  onInstalled,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onInstalled?.();
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'sidebar'
            ? 'w-full min-h-[40px] flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap'
            : 'inline-flex min-h-[40px] items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap'
        }
      >
        {isIOS ? (
          <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
        ) : (
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        )}
        <span>{isIOS ? '加入 iPhone / iPad 主畫面' : '安裝為桌面應用程式'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 id="pwa-guide-title" className="text-base font-bold text-slate-900">
                {isIOS ? '在 iPhone / iPad 安裝 LTPS 入口' : '安裝 LTPS 入口（PWA）'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="關閉安裝說明"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm text-slate-600 leading-relaxed">
              {isIOS ? (
                <ol className="list-decimal list-inside space-y-2.5 text-slate-700">
                  <li>點擊 Safari 瀏覽器底部的「分享」按鈕。</li>
                  <li>向下滑動選單，選擇「加入主畫面」。</li>
                  <li>確認名稱為「LTPS 入口」，點擊右上角「新增」即可完成。</li>
                </ol>
              ) : (
                <ol className="list-decimal list-inside space-y-2.5 text-slate-700">
                  <li>請確認使用獨立瀏覽器分頁開啟本系統（Chrome、Edge 或 Android Chrome）。</li>
                  <li>點擊網址列右側的「安裝」圖示，或於瀏覽器選單選擇「安裝應用程式／加入主畫面」。</li>
                  <li>安裝後可由桌面獨立視窗啟動，並自動支援離線介面快取。</li>
                </ol>
              )}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="w-full min-h-[44px] px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                >
                  我知道了
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
