import {
  Activity,
  Bell,
  BookOpen,
  History,
  KeyRound,
  LayoutGrid,
  ListChecks,
  LogOut,
  Users,
  X,
} from 'lucide-react';
import { ROLE_LABELS } from '../data/defaultPortalData';
import { PortalNavSection, PortalUserAccount } from '../types/portal';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  activeSection: PortalNavSection;
  onSelectSection: (section: PortalNavSection) => void;
  currentUser: PortalUserAccount;
  accounts: PortalUserAccount[];
  onSwitchAccount: (uid: string) => void;
  onSignOut: () => void;
  appCount: number;
  activeNoticeCount: number;
  auditCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onPwaInstalled: () => void;
  isSsoLive?: boolean;
  portalCloudSynced?: boolean;
}

const WORKSPACE_ITEMS: {
  id: PortalNavSection;
  label: string;
  icon: typeof LayoutGrid;
}[] = [
  { id: 'launcher', label: '應用總覽', icon: LayoutGrid },
  { id: 'manual', label: '操作手冊', icon: BookOpen },
];

const ADMIN_ITEMS: {
  id: PortalNavSection;
  label: string;
  icon: typeof LayoutGrid;
}[] = [
  { id: 'dashboard', label: '管理總覽', icon: Activity },
  { id: 'registry', label: '系統註冊表', icon: ListChecks },
  { id: 'accounts', label: '帳號權限控管', icon: Users },
  { id: 'audit', label: '系統日誌', icon: History },
  { id: 'announcements', label: '公告管理', icon: Bell },
  { id: 'integration', label: 'SSO 串接設定', icon: KeyRound },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  currentUser,
  accounts,
  onSwitchAccount,
  onSignOut,
  appCount,
  activeNoticeCount,
  auditCount,
  mobileOpen,
  onCloseMobile,
  onPwaInstalled,
  isSsoLive = false,
  portalCloudSynced = false,
}: SidebarProps) {
  const activeAccounts = accounts.filter((a) => a.status === 'active');

  const renderNavButton = (item: {
    id: PortalNavSection;
    label: string;
    icon: typeof LayoutGrid;
  }) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    const count =
      item.id === 'launcher'
        ? appCount
        : item.id === 'announcements' && activeNoticeCount > 0
          ? activeNoticeCount
          : item.id === 'audit'
            ? auditCount
            : null;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onSelectSection(item.id);
          onCloseMobile();
        }}
        aria-current={isActive ? 'page' : undefined}
        className={`w-full min-h-[42px] flex items-center justify-between px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-150 whitespace-nowrap ${
          isActive
            ? 'bg-slate-900 text-white'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{item.label}</span>
        </span>
        {count !== null && (
          <span
            className={`font-mono text-xs tabular-nums ${
              isActive ? 'text-slate-300' : 'text-slate-400'
            }`}
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex h-14 items-center justify-between px-4 border-b border-slate-200">
        <button
          type="button"
          onClick={() => {
            onSelectSection('launcher');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left rounded"
        >
          <BrandMark className="w-7 h-7 shrink-0" />
          <span>LTPS 系統入口</span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="關閉導覽選單"
          className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-500 hover:text-slate-900 rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto" aria-label="主要導覽">
        <div className="space-y-1">
          <p className="px-3 pb-1 text-xs font-medium text-slate-400">個人入口</p>
          {WORKSPACE_ITEMS.map(renderNavButton)}
        </div>

        <div className="space-y-1">
          <p className="px-3 pb-1 text-xs font-medium text-slate-400">管理控制台</p>
          {ADMIN_ITEMS.map(renderNavButton)}
        </div>
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-3">
        <PWAInstallButton variant="sidebar" onInstalled={onPwaInstalled} />

        <div className="pt-2 border-t border-slate-100 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{currentUser.name}</p>
              <p className="text-xs text-slate-500 truncate mt-0.5">
                {currentUser.department} · {ROLE_LABELS[currentUser.role]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onSignOut();
              }}
              aria-label="登出帳號"
              title="登出"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          {isSsoLive ? (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Account Hub SSO
              </span>
              {portalCloudSynced && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-medium">
                  ltps-portal 雲端同步
                </span>
              )}
            </div>
          ) : (
            <div>
              <label htmlFor="quick-account-switch" className="block text-[11px] text-slate-400 mb-1">
                管理員權限預覽（切換檢視）
              </label>
              <select
                id="quick-account-switch"
                value={currentUser.uid}
                onChange={(e) => {
                  onSwitchAccount(e.target.value);
                  onCloseMobile();
                }}
                className="w-full h-9 px-2.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:border-blue-700 focus:bg-white transition-colors"
              >
                {activeAccounts.map((acc) => (
                  <option key={acc.uid} value={acc.uid}>
                    {acc.name}（{ROLE_LABELS[acc.role]}）
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
