import { useMemo } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bell,
  KeyRound,
  Plus,
  Users,
} from 'lucide-react';
import {
  AUDIT_CATEGORY_LABELS,
  ROLE_LABELS,
  STATUS_LABELS,
} from '../data/defaultPortalData';
import {
  AuditLogEntry,
  PortalAnnouncement,
  PortalApp,
  PortalNavSection,
  PortalUserAccount,
} from '../types/portal';
import { AppIcon } from './AppIcon';

interface AdminDashboardViewProps {
  apps: PortalApp[];
  accounts: PortalUserAccount[];
  auditLogs: AuditLogEntry[];
  announcements: PortalAnnouncement[];
  onNavigate: (section: PortalNavSection) => void;
  onQuickRegisterApp: () => void;
}

export function AdminDashboardView({
  apps,
  accounts,
  auditLogs,
  announcements,
  onNavigate,
  onQuickRegisterApp,
}: AdminDashboardViewProps) {
  const stats = useMemo(() => {
    const activeApps = apps.filter((a) => a.status === 'active').length;
    const attentionApps = apps.length - activeApps;
    const activeAccounts = accounts.filter((a) => a.status === 'active').length;
    const suspendedAccounts = accounts.length - activeAccounts;
    const blockedEvents = auditLogs.filter((l) => l.outcome === 'blocked').length;
    const activeNotices = announcements.filter((n) => n.active).length;

    return {
      totalApps: apps.length,
      activeApps,
      attentionApps,
      totalAccounts: accounts.length,
      activeAccounts,
      suspendedAccounts,
      totalLogs: auditLogs.length,
      blockedEvents,
      activeNotices,
    };
  }, [apps, accounts, auditLogs, announcements]);

  const sortedApps = useMemo(() => [...apps].sort((a, b) => a.order - b.order), [apps]);
  const recentLogs = useMemo(() => auditLogs.slice(0, 6), [auditLogs]);

  const countUsersForApp = (app: PortalApp) =>
    accounts.filter(
      (acc) =>
        acc.status === 'active' &&
        (app.allowedRoles.includes(acc.role) || acc.extraAppIds.includes(app.appId))
    ).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">管理總覽</h1>
          <p className="mt-1 text-sm text-slate-500">
            僅管理員可見的維運摘要，協助快速掌握系統狀態、帳號啟停與近期安全稽核事件。
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onQuickRegisterApp}
            className="inline-flex min-h-[40px] items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>註冊新系統</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('accounts')}
            className="inline-flex min-h-[40px] items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap"
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>帳號權限</span>
          </button>
        </div>
      </div>

      {/* 4-column operational KPI strip */}
      <section aria-label="核心維運指標" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">已註冊系統</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.totalApps}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            <span className="text-emerald-700 font-medium">正常 {stats.activeApps}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className={stats.attentionApps > 0 ? 'text-amber-700 font-medium' : ''}>
              維護／測試 {stats.attentionApps}
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">納管校務帳號</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.totalAccounts}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            <span className="text-emerald-700 font-medium">啟用 {stats.activeAccounts}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className={stats.suspendedAccounts > 0 ? 'text-red-700 font-medium' : ''}>
              停用 {stats.suspendedAccounts}
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">稽核日誌留存</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.totalLogs}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            <span className={stats.blockedEvents > 0 ? 'text-red-700 font-medium' : ''}>
              封鎖紀錄 {stats.blockedEvents} 筆
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">入口顯示中公告</p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.activeNotices}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            共 {announcements.length} 則紀錄
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: System health & authorization coverage */}
        <section
          aria-label="各系統狀態與授權概況"
          className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-slate-900">已註冊系統健康與授權人數</h2>
            <button
              type="button"
              onClick={() => onNavigate('registry')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              <span>管理註冊表</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <ul className="divide-y divide-slate-100">
            {sortedApps.map((app) => {
              const userCount = countUsersForApp(app);
              return (
                <li
                  key={app.appId}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                      <AppIcon icon={app.icon} className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{app.name}</p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        <span className="font-mono">{app.appId}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>{app.platform}</span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={
                            app.status === 'active'
                              ? 'text-emerald-700 font-medium'
                              : app.status === 'maintenance'
                                ? 'text-amber-700 font-medium'
                                : 'text-slate-600 font-medium'
                          }
                        >
                          {STATUS_LABELS[app.status]}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {userCount} 人可用
                    </span>
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`開啟 ${app.name}`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Right: Recent audit events + quick management links */}
        <div className="xl:col-span-5 space-y-6">
          <section
            aria-label="近期稽核動態"
            className="bg-white border border-slate-200 rounded-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-slate-900">近期稽核動態</h2>
              <button
                type="button"
                onClick={() => onNavigate('audit')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
              >
                <span>完整日誌</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            {recentLogs.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-slate-500">
                目前尚無系統日誌紀錄。
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentLogs.map((log) => (
                  <li key={log.id} className="px-5 py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900 truncate">{log.action}</p>
                      <span
                        className={`text-[11px] font-medium shrink-0 ${
                          log.outcome === 'blocked'
                            ? 'text-red-700'
                            : log.outcome === 'warning'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {log.outcome === 'blocked'
                          ? '已封鎖'
                          : log.outcome === 'warning'
                            ? '警示'
                            : '成功'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {log.actorName}（{ROLE_LABELS[log.actorRole]}）·{' '}
                      {AUDIT_CATEGORY_LABELS[log.category]} ·{' '}
                      <span className="font-mono">{log.target}</span>
                    </p>
                    <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {log.timestamp}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section
            aria-label="常用管理入口"
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <h2 className="text-sm font-bold text-slate-900">維運快捷操作</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="min-h-[44px] flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
              >
                <Bell className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                <span className="truncate">管理入口公告</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('integration')}
                className="min-h-[44px] flex items-center gap-2 px-3.5 py-2.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
              >
                <KeyRound className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                <span className="truncate">SSO 與 SDK 設定</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
