import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bell,
  Check,
  Copy,
  LayoutGrid,
  List,
  MoreHorizontal,
  Pin,
  PinOff,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { STATUS_LABELS } from '../data/defaultPortalData';
import { LtpsSdkConfig, PortalAnnouncement, PortalApp } from '../types/portal';
import { AppSquircleBadge, resolveAppShortName } from './AppIcon';

interface AppLauncherViewProps {
  apps: PortalApp[];
  pinnedIds: string[];
  recentVisits: Record<string, string>;
  announcements: PortalAnnouncement[];
  sdkConfig: LtpsSdkConfig;
  isAdmin: boolean;
  onTogglePin: (appId: string) => void;
  onRecordVisit: (appId: string) => void;
  onOpenRegistry: () => void;
  onNotify: (message: string) => void;
}

export function AppLauncherView({
  apps,
  pinnedIds,
  recentVisits,
  announcements,
  sdkConfig,
  isAdmin,
  onTogglePin,
  onRecordVisit,
  onOpenRegistry,
  onNotify,
}: AppLauncherViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'launchpad' | 'list'>('launchpad');
  const [pinEditMode, setPinEditMode] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dismissedNoticeIds, setDismissedNoticeIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const visibleAnnouncements = useMemo(
    () => announcements.filter((a) => a.active && !dismissedNoticeIds.includes(a.id)),
    [announcements, dismissedNoticeIds]
  );

  const categories = useMemo(() => {
    return Array.from(new Set(apps.map((app) => app.category).filter(Boolean)));
  }, [apps]);

  const filteredApps = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return [...apps]
      .sort((a, b) => a.order - b.order)
      .filter((app) => {
        if (selectedCategory === 'pinned' && !pinnedIds.includes(app.appId)) {
          return false;
        }
        if (
          selectedCategory !== 'all' &&
          selectedCategory !== 'pinned' &&
          app.category !== selectedCategory
        ) {
          return false;
        }
        if (!query) return true;
        const shortName = resolveAppShortName(app).toLowerCase();
        return (
          app.name.toLowerCase().includes(query) ||
          shortName.includes(query) ||
          app.appId.toLowerCase().includes(query) ||
          app.description.toLowerCase().includes(query) ||
          app.category.toLowerCase().includes(query) ||
          app.url.toLowerCase().includes(query)
        );
      });
  }, [apps, pinnedIds, searchQuery, selectedCategory]);

  const pinnedApps = useMemo(
    () => filteredApps.filter((app) => pinnedIds.includes(app.appId)),
    [filteredApps, pinnedIds]
  );

  const otherApps = useMemo(
    () =>
      selectedCategory === 'pinned'
        ? []
        : filteredApps.filter((app) => !pinnedIds.includes(app.appId)),
    [filteredApps, pinnedIds, selectedCategory]
  );

  const handleCopyUrl = async (app: PortalApp) => {
    try {
      await navigator.clipboard.writeText(app.url);
      setCopiedId(app.appId);
      onNotify(`已複製「${resolveAppShortName(app)}」網址`);
      window.setTimeout(() => {
        setCopiedId((current) => (current === app.appId ? null : current));
      }, 1800);
    } catch {
      onNotify('瀏覽器不支援自動複製，請手動選取網址。');
    }
  };

  const linkTarget = sdkConfig.ssoRedirectMode === 'new-tab' ? '_blank' : '_self';
  const linkRel = sdkConfig.ssoRedirectMode === 'new-tab' ? 'noopener noreferrer' : undefined;

  const renderLaunchpadTile = (app: PortalApp) => {
    const isPinned = pinnedIds.includes(app.appId);
    const shortName = resolveAppShortName(app);
    const isCopied = copiedId === app.appId;
    const lastVisit = recentVisits[app.appId];
    const tooltipText = [
      app.name,
      app.description ? `— ${app.description}` : '',
      lastVisit ? `（上次開啟 ${lastVisit}）` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const statusBadge =
      app.status === 'maintenance' ? (
        <span
          title="維護中"
          className="absolute -bottom-1 -right-1 px-1.5 py-0.5 text-[10px] font-bold leading-none rounded-full bg-amber-500 text-white ring-2 ring-white shadow-xs"
        >
          維護
        </span>
      ) : app.status === 'beta' ? (
        <span
          title="測試中"
          className="absolute -bottom-1 -right-1 px-1.5 py-0.5 text-[10px] font-bold leading-none rounded-full bg-indigo-600 text-white ring-2 ring-white shadow-xs"
        >
          Beta
        </span>
      ) : null;

    const pinCornerBadge = isPinned ? (
      <span
        aria-hidden="true"
        className="absolute -top-1 -left-1 w-5 h-5 rounded-full bg-[#1F5F52] text-white ring-2 ring-white flex items-center justify-center shadow-xs"
      >
        <Pin className="w-2.5 h-2.5 fill-current" />
      </span>
    ) : null;

    const tileInner = (
      <>
        <div className="relative flex items-center justify-center transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:scale-[1.05] group-active:scale-[0.97]">
          <AppSquircleBadge app={app} size="lg" />
          {pinCornerBadge}
          {statusBadge}
        </div>

        <div className="mt-3 w-full px-1 text-center space-y-0.5">
          <p className="text-[13.5px] sm:text-sm font-semibold text-[#1F2421] leading-snug tracking-tight line-clamp-2 group-hover:text-[#174B3E] transition-colors">
            {shortName}
          </p>
          <p className="text-[11px] font-medium text-[#74807A] truncate">
            {app.status === 'maintenance'
              ? '系統維護中'
              : app.status === 'beta'
                ? `${app.category} · 測試`
                : app.category}
          </p>
        </div>
      </>
    );

    if (pinEditMode) {
      return (
        <button
          key={app.appId}
          type="button"
          onClick={() => onTogglePin(app.appId)}
          aria-pressed={isPinned}
          className={`group relative flex flex-col items-center rounded-2xl px-2 py-3.5 transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#1F5F52]/40 ${
            isPinned
              ? 'bg-[#E9F2EF]/80 ring-1 ring-[#1F5F52]/35'
              : 'bg-[#FAF8F4] ring-1 ring-[#E5E1D8] hover:bg-white'
          }`}
        >
          <span
            className={`absolute top-2 right-2 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
              isPinned
                ? 'bg-[#1F5F52] text-white'
                : 'bg-white text-[#5B6660] border border-[#E5E1D8]'
            }`}
          >
            {isPinned ? '已釘選' : '+ 常用'}
          </span>
          {tileInner}
        </button>
      );
    }

    return (
      <div
        key={app.appId}
        className="group relative flex flex-col items-center rounded-2xl px-2 py-3.5 transition-all duration-150 hover:bg-[#FAF8F4] hover:ring-1 hover:ring-[#E5E1D8]"
      >
        {/* 滑鼠懸停快捷動作（不干擾點擊啟動主區域） */}
        <div className="absolute top-1.5 right-1.5 z-20 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onTogglePin(app.appId);
            }}
            aria-label={isPinned ? `取消釘選 ${shortName}` : `釘選 ${shortName}`}
            title={isPinned ? '取消常用釘選' : '釘選為常用系統'}
            className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-colors ${
              isPinned
                ? 'bg-[#E9F2EF] border-[#BFD9D1] text-[#174B3E]'
                : 'bg-white/95 border-[#E5E1D8] text-[#5B6660] hover:text-[#1F2421]'
            }`}
          >
            {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void handleCopyUrl(app);
            }}
            aria-label={`複製 ${shortName} 網址`}
            title="複製系統網址"
            className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/95 border border-[#E5E1D8] text-[#5B6660] hover:text-[#1F2421] transition-colors"
          >
            {isCopied ? (
              <Check className="w-3.5 h-3.5 text-[#1F5F52]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        <a
          href={app.url}
          target={linkTarget}
          rel={linkRel}
          title={tooltipText}
          onClick={() => onRecordVisit(app.appId)}
          className="w-full flex flex-col items-center focus:outline-none rounded-xl"
        >
          {tileInner}
        </a>
      </div>
    );
  };

  const renderListTable = (items: PortalApp[]) => (
    <div className="bg-white border border-[#E5E1D8] rounded-2xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E5E1D8] bg-[#FAF8F4] text-xs font-medium text-[#5B6660]">
              <th className="py-3 px-4">應用程式</th>
              <th className="py-3 px-4">分類</th>
              <th className="py-3 px-4">狀態</th>
              <th className="py-3 px-4 hidden md:table-cell">網址</th>
              <th className="py-3 px-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EFECE4] text-sm">
            {items.map((app) => {
              const isPinned = pinnedIds.includes(app.appId);
              const shortName = resolveAppShortName(app);
              return (
                <tr key={app.appId} className="hover:bg-[#FAF8F4]/70 transition-colors">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <AppSquircleBadge app={app} size="sm" />
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1F2421] truncate">{shortName}</p>
                        <p className="text-xs text-[#74807A] truncate">
                          {app.name}
                          {isAdmin ? ` · ${app.appId}` : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#5B6660] whitespace-nowrap">
                    {app.category}
                  </td>
                  <td className="py-3 px-4 text-xs whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        app.status === 'active'
                          ? 'text-[#1F5F52]'
                          : app.status === 'maintenance'
                            ? 'text-amber-700'
                            : 'text-indigo-700'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          app.status === 'active'
                            ? 'bg-[#1F5F52]'
                            : app.status === 'maintenance'
                              ? 'bg-amber-500'
                              : 'bg-indigo-500'
                        }`}
                      />
                      {STATUS_LABELS[app.status]}
                    </span>
                  </td>
                  <td className="py-3 px-4 hidden md:table-cell">
                    <span className="font-mono text-xs text-[#74807A] block max-w-[260px] truncate">
                      {app.url}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onTogglePin(app.appId)}
                        aria-label={isPinned ? `取消釘選 ${shortName}` : `釘選 ${shortName}`}
                        className={`p-2 rounded-lg transition-colors ${
                          isPinned
                            ? 'text-[#1F5F52] bg-[#E9F2EF]'
                            : 'text-[#74807A] hover:text-[#1F2421] hover:bg-[#FAF8F4]'
                        }`}
                      >
                        {isPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl(app)}
                        aria-label={`複製 ${shortName} 網址`}
                        className="p-2 text-[#74807A] hover:text-[#1F2421] hover:bg-[#FAF8F4] rounded-lg transition-colors"
                      >
                        {copiedId === app.appId ? (
                          <Check className="w-4 h-4 text-[#1F5F52]" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                      <a
                        href={app.url}
                        target={linkTarget}
                        rel={linkRel}
                        onClick={() => onRecordVisit(app.appId)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] rounded-lg transition-colors whitespace-nowrap"
                      >
                        <span>開啟</span>
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* 精簡單行系統公告提示條（不壓縮 App Launcher 主畫布） */}
      {visibleAnnouncements.length > 0 && (
        <div className="space-y-2">
          {visibleAnnouncements.map((notice) => (
            <div
              key={notice.id}
              role="status"
              className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border text-xs sm:text-sm ${
                notice.severity === 'warning'
                  ? 'bg-amber-50/90 border-amber-200/80 text-amber-950'
                  : 'bg-[#E9F2EF]/80 border-[#CBE0D9] text-[#154239]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Bell className="w-4 h-4 shrink-0 opacity-80" aria-hidden="true" />
                <p className="truncate">
                  <span className="font-semibold">{notice.title}</span>
                  {notice.content && (
                    <span className="opacity-85"> — {notice.content}</span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDismissedNoticeIds((prev) => [...prev, notice.id])}
                aria-label="暫時隱藏此公告"
                className="p-1 rounded-lg opacity-65 hover:opacity-100 hover:bg-black/5 transition-colors shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* macOS App Launcher 風格主畫布 */}
      <section
        aria-label="校務應用程式啟動器"
        className="bg-white border border-[#E5E1D8] rounded-3xl shadow-[0_2px_16px_rgba(31,36,33,0.04)] overflow-visible"
      >
        {/* 頂部 Spotlight 搜尋列 ＋ 右側 ⋯ 選單 */}
        <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-[#EFECE4] space-y-3.5">
          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4.5 h-4.5 text-[#74807A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜尋校務應用程式（按 / 快速聚焦）..."
                aria-label="搜尋校務應用程式"
                className="w-full h-11 pl-10 pr-9 text-sm sm:text-[15px] text-[#1F2421] placeholder:text-[#8E9893] bg-[#FAF8F4] border border-[#E5E1D8] rounded-2xl focus:bg-white focus:border-[#1F5F52] focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="清除搜尋"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#74807A] hover:text-[#1F2421] rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* 檢視模式與釘選整理選單（⋯） */}
            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="啟動器檢視與整理選項"
                className={`w-11 h-11 rounded-2xl border flex items-center justify-center transition-colors ${
                  menuOpen || pinEditMode
                    ? 'bg-[#E9F2EF] border-[#BFD9D1] text-[#174B3E]'
                    : 'bg-[#FAF8F4] border-[#E5E1D8] text-[#5B6660] hover:text-[#1F2421] hover:border-[#CFC9BC]'
                }`}
              >
                <MoreHorizontal className="w-5 h-5" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-52 bg-white border border-[#E5E1D8] rounded-2xl shadow-xl p-1.5 z-30 text-xs"
                >
                  <p className="px-2.5 py-1.5 text-[11px] font-medium text-[#74807A]">
                    檢視方式
                  </p>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setViewMode('launchpad');
                      setMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition-colors ${
                      viewMode === 'launchpad'
                        ? 'bg-[#E9F2EF] text-[#174B3E] font-semibold'
                        : 'text-[#1F2421] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                      <span>圖示啟動器（預設）</span>
                    </span>
                    {viewMode === 'launchpad' && <Check className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setViewMode('list');
                      setPinEditMode(false);
                      setMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition-colors ${
                      viewMode === 'list'
                        ? 'bg-[#E9F2EF] text-[#174B3E] font-semibold'
                        : 'text-[#1F2421] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <List className="w-4 h-4" aria-hidden="true" />
                      <span>詳細清單檢視</span>
                    </span>
                    {viewMode === 'list' && <Check className="w-3.5 h-3.5" />}
                  </button>

                  <div className="my-1.5 border-t border-[#EFECE4]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setViewMode('launchpad');
                      setPinEditMode((prev) => !prev);
                      setMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl transition-colors ${
                      pinEditMode
                        ? 'bg-[#E9F2EF] text-[#174B3E] font-semibold'
                        : 'text-[#1F2421] hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <Pin className="w-4 h-4" aria-hidden="true" />
                      <span>{pinEditMode ? '結束整理常用釘選' : '整理常用釘選'}</span>
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 橫向分類膠囊列 */}
          <div
            role="tablist"
            aria-label="應用程式分類篩選"
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-[#1F5F52] border-[#1F5F52] text-white'
                  : 'bg-[#FAF8F4] border-[#E5E1D8] text-[#5B6660] hover:text-[#1F2421] hover:border-[#CFC9BC]'
              }`}
            >
              全部應用 ({apps.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'pinned'}
              onClick={() => setSelectedCategory('pinned')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === 'pinned'
                  ? 'bg-[#1F5F52] border-[#1F5F52] text-white'
                  : 'bg-[#FAF8F4] border-[#E5E1D8] text-[#5B6660] hover:text-[#1F2421] hover:border-[#CFC9BC]'
              }`}
            >
              常用釘選 ({pinnedIds.filter((id) => apps.some((a) => a.appId === id)).length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-[#1F5F52] border-[#1F5F52] text-white'
                    : 'bg-[#FAF8F4] border-[#E5E1D8] text-[#5B6660] hover:text-[#1F2421] hover:border-[#CFC9BC]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* 釘選整理模式提示列 */}
        {pinEditMode && (
          <div className="px-4 sm:px-6 py-2.5 bg-[#E9F2EF]/80 border-b border-[#CBE0D9] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#154239]">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>點選任一應用程式即可釘選或取消釘選至最上方常用列。</span>
            </div>
            <button
              type="button"
              onClick={() => setPinEditMode(false)}
              className="px-3 py-1 text-xs font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] rounded-lg transition-colors whitespace-nowrap"
            >
              完成整理
            </button>
          </div>
        )}

        {/* 主應用程式顯示區 */}
        <div className="p-4 sm:p-6">
          {filteredApps.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-sm font-medium text-[#5B6660]">
                找不到符合「{searchQuery || selectedCategory}」的授權應用程式
              </p>
              <div className="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-[#1F2421] bg-[#FAF8F4] border border-[#E5E1D8] hover:bg-[#EFECE4] rounded-xl transition-colors"
                >
                  顯示全部應用
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={onOpenRegistry}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] rounded-xl transition-colors"
                  >
                    前往系統註冊表
                  </button>
                )}
              </div>
            </div>
          ) : viewMode === 'list' ? (
            renderListTable(filteredApps)
          ) : (
            <div className="space-y-6">
              {/* 上半排：常用／已釘選系統 */}
              {pinnedApps.length > 0 && (
                <div>
                  <div className="flex items-center justify-between px-1 mb-2.5">
                    <span className="text-xs font-semibold text-[#5B6660] tracking-wide">
                      常用系統
                    </span>
                    <span className="text-[11px] text-[#8E9893]">
                      點擊圖示立即開啟
                    </span>
                  </div>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 gap-x-2 sm:gap-x-3 gap-y-4">
                    {pinnedApps.map(renderLaunchpadTile)}
                  </div>
                </div>
              )}

              {/* 極細水平分隔線（呼應 macOS Launchpad 上下分區節奏） */}
              {pinnedApps.length > 0 && otherApps.length > 0 && (
                <div className="border-t border-[#EFECE4]" />
              )}

              {/* 下半區：其餘已授權系統 */}
              {otherApps.length > 0 && (
                <div>
                  {pinnedApps.length > 0 && (
                    <div className="flex items-center justify-between px-1 mb-2.5">
                      <span className="text-xs font-semibold text-[#5B6660] tracking-wide">
                        其他授權系統
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 gap-x-2 sm:gap-x-3 gap-y-4">
                    {otherApps.map(renderLaunchpadTile)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
