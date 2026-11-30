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

  // 在側邊欄極簡模式下，僅於實際可安裝或 iOS Safari 時顯示，避免平白佔用左下角空間
  if (variant === 'sidebar' && !isInstallable && !isIOS) {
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
            ? 'w-full min-h-[36px] flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold text-[#174B3E] bg-[#E9F2EF] hover:bg-[#D9EAE4] rounded-xl transition-colors whitespace-nowrap'
            : 'inline-flex min-h-[38px] items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#174B3E] bg-white border border-[#E5E1D8] hover:bg-[#FAF8F4] rounded-xl transition-colors whitespace-nowrap'
        }
      >
        {isIOS ? (
          <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{isIOS ? '加入主畫面 App' : '安裝桌面應用程式'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1F2421]/35"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="bg-white border border-[#E5E1D8] rounded-2xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#EFECE4]">
              <h3 id="pwa-guide-title" className="text-base font-bold text-[#1F2421]">
                {isIOS ? '在 iPhone / iPad 安裝 LTPS 入口' : '安裝 LTPS 入口（PWA）'}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="關閉安裝說明"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center text-[#74807A] hover:text-[#1F2421] rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm text-[#5B6660] leading-relaxed">
              {isIOS ? (
                <ol className="list-decimal list-inside space-y-2.5 text-[#1F2421]">
                  <li>點擊 Safari 瀏覽器底部的「分享」按鈕。</li>
                  <li>向下滑動選單，選擇「加入主畫面」。</li>
                  <li>確認名稱為「LTPS 入口」，點擊右上角「新增」即可完成。</li>
                </ol>
              ) : (
                <ol className="list-decimal list-inside space-y-2.5 text-[#1F2421]">
                  <li>請確認使用獨立瀏覽器分頁開啟本系統（Chrome、Edge 或 Android Chrome）。</li>
                  <li>點擊網址列右側的「安裝」圖示，或於瀏覽器選單選擇「安裝應用程式／加入主畫面」。</li>
                  <li>安裝後可由桌面獨立視窗啟動，並自動支援離線介面快取。</li>
                </ol>
              )}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="w-full min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] rounded-xl transition-colors"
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
