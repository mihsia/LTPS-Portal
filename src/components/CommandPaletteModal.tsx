import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, CornerDownLeft, Search, X } from 'lucide-react';
import { LtpsSdkConfig, PortalApp, PortalNavSection } from '../types/portal';
import { AppIcon } from './AppIcon';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  apps: PortalApp[];
  sdkConfig: LtpsSdkConfig;
  isAdmin: boolean;
  onRecordVisit: (appId: string) => void;
  onNavigate: (section: PortalNavSection) => void;
}

const SECTION_SHORTCUTS: { id: PortalNavSection; label: string; adminOnly?: boolean }[] = [
  { id: 'launcher', label: '應用總覽' },
  { id: 'manual', label: '操作手冊' },
  { id: 'dashboard', label: '管理總覽', adminOnly: true },
  { id: 'registry', label: '系統註冊表', adminOnly: true },
  { id: 'accounts', label: '帳號權限控管', adminOnly: true },
  { id: 'audit', label: '系統日誌', adminOnly: true },
  { id: 'announcements', label: '公告管理', adminOnly: true },
  { id: 'integration', label: 'SSO 串接設定', adminOnly: true },
];

export function CommandPaletteModal({
  open,
  onClose,
  apps,
  sdkConfig,
  isAdmin,
  onRecordVisit,
  onNavigate,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const normalized = query.trim().toLowerCase();

  const matchedApps = useMemo(() => {
    return apps.filter(
      (app) =>
        !normalized ||
        app.name.toLowerCase().includes(normalized) ||
        app.appId.toLowerCase().includes(normalized) ||
        app.category.toLowerCase().includes(normalized)
    );
  }, [apps, normalized]);

  const matchedPages = useMemo(() => {
    return SECTION_SHORTCUTS.filter(
      (item) =>
        (!item.adminOnly || isAdmin) &&
        (!normalized || item.label.toLowerCase().includes(normalized))
    );
  }, [isAdmin, normalized]);

  if (!open) return null;

  const linkTarget = sdkConfig.ssoRedirectMode === 'new-tab' ? '_blank' : '_self';
  const linkRel = sdkConfig.ssoRedirectMode === 'new-tab' ? 'noopener noreferrer' : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="快速啟動與搜尋"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 h-14 border-b border-slate-200">
          <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="輸入系統名稱、appId 或功能頁面..."
            className="flex-1 text-sm text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉快速搜尋"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[62vh] overflow-y-auto p-3 space-y-4">
          {matchedApps.length > 0 && (
            <div>
              <p className="px-2.5 pb-1.5 text-xs font-medium text-slate-400">
                已授權系統
              </p>
              <div className="space-y-1">
                {matchedApps.map((app) => (
                  <a
                    key={app.appId}
                    href={app.url}
                    target={linkTarget}
                    rel={linkRel}
                    onClick={() => {
                      onRecordVisit(app.appId);
                      onClose();
                    }}
                    className="flex items-center justify-between gap-3 px-3 py-2.5 min-h-[48px] rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <AppIcon icon={app.icon} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {app.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          <span className="font-mono">{app.appId}</span> · {app.category}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {matchedPages.length > 0 && (
            <div>
              <p className="px-2.5 pb-1.5 text-xs font-medium text-slate-400">
                入口頁面
              </p>
              <div className="space-y-1">
                {matchedPages.map((page) => (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() => {
                      onNavigate(page.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 min-h-[44px] text-left rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
                      <BookOpen className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      <span>{page.label}</span>
                    </span>
                    <CornerDownLeft className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedApps.length === 0 && matchedPages.length === 0 && (
            <div className="py-10 text-center text-sm text-slate-500">
              找不到與「{query}」相符的系統或功能。
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
