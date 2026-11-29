import { useMemo, useRef, useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Copy,
  Check,
  LayoutGrid,
  List,
  Pin,
  PinOff,
  Search,
  X,
} from 'lucide-react';
import { STATUS_LABELS } from '../data/defaultPortalData';
import { LtpsSdkConfig, PortalAnnouncement, PortalApp } from '../types/portal';
import { AppIcon } from './AppIcon';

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
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [dismissedNoticeIds, setDismissedNoticeIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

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
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const visibleAnnouncements = useMemo(
    () => announcements.filter((a) => a.active && !dismissedNoticeIds.includes(a.id)),
    [announcements, dismissedNoticeIds]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(apps.map((app) => app.category)));
    return unique;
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
        return (
          app.name.toLowerCase().includes(query) ||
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
      onNotify(`已複製「${app.name}」網址`);
      window.setTimeout(() => {
        setCopiedId((current) => (current === app.appId ? null : current));
      }, 1800);
    } catch {
      onNotify('瀏覽器不支援自動複製，請手動選取網址。');
    }
  };

  const linkTarget = sdkConfig.ssoRedirectMode === 'new-tab' ? '_blank' : '_self';
  const linkRel = sdkConfig.ssoRedirectMode === 'new-tab' ? 'noopener noreferrer' : undefined;

  const getStatusClass = (status: PortalApp['status']) => {
    if (status === 'active') return 'text-emerald-700';
    if (status === 'maintenance') return 'text-amber-700';
    return 'text-slate-600';
  };

  const renderAppCard = (app: PortalApp) => {
    const isPinned = pinnedIds.includes(app.appId);
    const lastVisit = recentVisits[app.appId];
    const isCopied = copiedId === app.appId;

    return (
      <article
        key={app.appId}
        className="group bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between transition-colors duration-150 hover:border-slate-300"
      >
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 group-hover:bg-blue-50 group-hover:text-blue-700 transition-colors duration-150">
                <AppIcon icon={app.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-slate-900 truncate">
                  {app.name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 flex items-center flex-wrap gap-x-1.5 gap-y-0.5">
                  {isAdmin && (
                    <>
                      <span className="font-mono text-[11px]">{app.appId}</span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
                  <span>{app.category}</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-medium ${getStatusClass(app.status)}`}>
                    {STATUS_LABELS[app.status]}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onTogglePin(app.appId)}
              aria-label={isPinned ? `取消釘選 ${app.name}` : `釘選 ${app.name}`}
              title={isPinned ? '取消釘選' : '釘選為常用系統'}
              className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors shrink-0 ${
                isPinned
                  ? 'text-blue-700 bg-blue-50 hover:bg-blue-100'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
              }`}
            >
              {isPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />}
            </button>
          </div>

          <p className="mt-3.5 text-sm text-slate-600 leading-relaxed line-clamp-2 min-h-[2.75rem]">
            {app.description || '已串接 LTPS 單一登入驗證之應用程式。'}
          </p>
        </div>

        <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-3">
          <div className="min-w-0 text-xs text-slate-400 truncate">
            {lastVisit ? (
              <span className="tabular-nums">上次開啟 {lastVisit}</span>
            ) : isAdmin ? (
              <span>{app.platform}</span>
            ) : (
              <span>單一登入免重輸密碼</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleCopyUrl(app)}
              aria-label={`複製 ${app.name} 網址`}
              title="複製網址"
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              {isCopied ? (
                <Check className="w-4 h-4 text-emerald-700" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
            <a
              href={app.url}
              target={linkTarget}
              rel={linkRel}
              onClick={() => onRecordVisit(app.appId)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>開啟系統</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </article>
    );
  };

  const renderListTable = (items: PortalApp[]) => (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <th className="py-3 px-4">系統名稱</th>
              <th className="py-3 px-4">分類</th>
              <th className="py-3 px-4">平台與狀態</th>
              <th className="py-3 px-4">網址</th>
              <th className="py-3 px-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {items.map((app) => {
              const isPinned = pinnedIds.includes(app.appId);
              return (
                <tr
                  key={app.appId}
                  className="hover:bg-slate-50/80 transition-colors duration-150"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3 min-w-[200px]">
                      <div className="w-8 h-8 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <AppIcon icon={app.icon} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{app.name}</p>
                        <p className="font-mono text-xs text-slate-500 truncate">{app.appId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">{app.category}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap text-xs">
                    <span className="text-slate-600">{app.platform}</span>
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className={`font-medium ${getStatusClass(app.status)}`}>
                      {STATUS_LABELS[app.status]}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-mono text-xs text-slate-500 block max-w-[260px] truncate">
                      {app.url}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onTogglePin(app.appId)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                      >
                        {isPinned ? '取消釘選' : '釘選'}
                      </button>
                      <a
                        href={app.url}
                        target={linkTarget}
                        rel={linkRel}
                        onClick={() => onRecordVisit(app.appId)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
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
    <div className="space-y-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            校務應用總覽
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            顯示您目前帳號已授權的 <span className="font-mono tabular-nums text-slate-700">{apps.length}</span> 個系統，點選即可透過單一登入開啟。
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full lg:w-auto">
          <div className="relative flex-1 lg:w-72">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜尋系統名稱、代碼或分類（按 /）"
              aria-label="搜尋應用程式"
              className="w-full h-10 pl-9 pr-8 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:border-blue-700 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="清除搜尋"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg shrink-0"
            role="group"
            aria-label="檢視模式切換"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="卡片檢視"
              aria-pressed={viewMode === 'grid'}
              className={`p-2 rounded-md transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="清單檢視"
              aria-pressed={viewMode === 'list'}
              className={`p-2 rounded-md transition-colors ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {visibleAnnouncements.length > 0 && (
        <section aria-label="系統公告" className="space-y-2.5">
          {visibleAnnouncements.map((notice) => (
            <div
              key={notice.id}
              className={`flex items-start justify-between gap-4 px-4 py-3 rounded-xl border text-sm ${
                notice.severity === 'warning'
                  ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <div className="min-w-0">
                <span className="font-semibold text-slate-900 mr-2">{notice.title}</span>
                <span className="text-slate-600">{notice.content}</span>
                <span className="ml-2 font-mono text-xs text-slate-400 tabular-nums">
                  {notice.createdAt}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDismissedNoticeIds((prev) => [...prev, notice.id])}
                aria-label={`關閉公告 ${notice.title}`}
                className="p-1 text-slate-400 hover:text-slate-700 rounded shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </section>
      )}

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            selectedCategory === 'all'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          全部系統
        </button>
        <button
          type="button"
          onClick={() => setSelectedCategory('pinned')}
          className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            selectedCategory === 'pinned'
              ? 'bg-slate-900 text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:border-slate-300'
          }`}
        >
          已釘選
        </button>
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setSelectedCategory(category)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === category
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {filteredApps.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-14 text-center">
          <p className="text-base font-semibold text-slate-900">沒有符合條件的系統</p>
          <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
            {searchQuery || selectedCategory !== 'all'
              ? '請嘗試調整搜尋關鍵字或切換回全部系統分類。'
              : '目前角色尚未被指派任何系統權限，請聯繫系統管理員。'}
          </p>
          <div className="mt-5 flex items-center justify-center gap-3">
            {(searchQuery || selectedCategory !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                重設篩選條件
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={onOpenRegistry}
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
              >
                前往系統註冊表
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'list' ? (
        <section aria-label="系統清單">{renderListTable(filteredApps)}</section>
      ) : (
        <div className="space-y-8">
          {pinnedApps.length > 0 && (
            <section aria-label="已釘選常用系統">
              <div className="flex items-baseline justify-between mb-3.5">
                <h2 className="text-sm font-semibold text-slate-900">常用系統</h2>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {pinnedApps.length} 項
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {pinnedApps.map(renderAppCard)}
              </div>
            </section>
          )}

          {otherApps.length > 0 && (
            <section aria-label="其他已授權系統">
              <div className="flex items-baseline justify-between mb-3.5">
                <h2 className="text-sm font-semibold text-slate-900">
                  {pinnedApps.length > 0 ? '其他系統' : '授權系統清單'}
                </h2>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {otherApps.length} 項
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {otherApps.map(renderAppCard)}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
