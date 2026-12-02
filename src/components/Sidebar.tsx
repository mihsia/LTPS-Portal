import {
  Activity,
  Bell,
  BookOpen,
  ClipboardList,
  History,
  KeyRound,
  LayoutGrid,
  ListChecks,
  Users,
  X,
} from 'lucide-react';
import {
  PORTAL_UPDATED_DATE,
  PORTAL_VERSION,
  ROLE_LABELS,
} from '../data/defaultPortalData';
import { PortalNavSection, PortalUserAccount } from '../types/portal';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  activeSection: PortalNavSection;
  onSelectSection: (section: PortalNavSection) => void;
  currentUser: PortalUserAccount;
  accounts: PortalUserAccount[];
  onSwitchAccount: (uid: string) => void;
  appCount: number;
  activeNoticeCount: number;
  auditCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onPwaInstalled: () => void;
  isSsoLive?: boolean;
  portalCloudSynced?: boolean;
}

interface NavItemDef {
  id: PortalNavSection;
  label: string;
  icon: typeof LayoutGrid;
  softBg: string;
  softText: string;
}

interface NavGroupDef {
  title: string;
  items: NavItemDef[];
}

/**
 * 依模組功能劃分四大區塊，並統一所有選單名稱為 4 字全形中文以達成工整對齊。
 */
const SIDEBAR_GROUPS: NavGroupDef[] = [
  {
    title: '個人入口',
    items: [
      {
        id: 'launcher',
        label: '應用總覽',
        icon: LayoutGrid,
        softBg: 'bg-[#E9F2EF]',
        softText: 'text-[#1F5F52]',
      },
    ],
  },
  {
    title: '系統管理',
    items: [
      {
        id: 'dashboard',
        label: '管理總覽',
        icon: Activity,
        softBg: 'bg-[#E9F2EF]',
        softText: 'text-[#1F5F52]',
      },
      {
        id: 'registry',
        label: '系統註冊',
        icon: ListChecks,
        softBg: 'bg-[#F3EEFD]',
        softText: 'text-[#6D28D9]',
      },
      {
        id: 'accounts',
        label: '帳號權限',
        icon: Users,
        softBg: 'bg-[#EAF3FF]',
        softText: 'text-[#1D4ED8]',
      },
      {
        id: 'announcements',
        label: '公告管理',
        icon: Bell,
        softBg: 'bg-[#FEF3E6]',
        softText: 'text-[#B45309]',
      },
    ],
  },
  {
    title: '安全稽核',
    items: [
      {
        id: 'integration',
        label: '串接設定',
        icon: KeyRound,
        softBg: 'bg-[#EFECE4]',
        softText: 'text-[#4B5550]',
      },
      {
        id: 'audit',
        label: '稽核日誌',
        icon: ClipboardList,
        softBg: 'bg-[#FDEEEF]',
        softText: 'text-[#B91C1C]',
      },
    ],
  },
  {
    title: '說明紀錄',
    items: [
      {
        id: 'manual',
        label: '操作手冊',
        icon: BookOpen,
        softBg: 'bg-[#EEF2F6]',
        softText: 'text-[#3F5368]',
      },
      {
        id: 'changelog',
        label: '版本日誌',
        icon: History,
        softBg: 'bg-[#EFECE4]',
        softText: 'text-[#4B5550]',
      },
    ],
  },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  currentUser,
  accounts,
  onSwitchAccount,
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

  const renderNavButton = (item: NavItemDef) => {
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
        className={`w-full min-h-[40px] flex items-center justify-between px-2.5 py-1.5 text-[13.5px] rounded-xl transition-colors duration-150 whitespace-nowrap ${
          isActive
            ? 'bg-[#E9F2EF] text-[#174B3E] font-semibold'
            : 'text-[#4A5550] font-medium hover:bg-[#FAF8F4] hover:text-[#1F2421]'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
              isActive
                ? 'bg-[#1F5F52] text-white'
                : `${item.softBg} ${item.softText}`
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="tracking-[0.04em]">{item.label}</span>
        </span>
        {count !== null && (
          <span
            className={`font-mono text-xs tabular-nums ${
              isActive ? 'text-[#1F5F52]' : 'text-[#8E9893]'
            }`}
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  const statusTooltip = isSsoLive
    ? portalCloudSynced
      ? 'Account Hub SSO 已連線 · ltps-portal Firestore 雲端同步中'
      : 'Account Hub SSO 已連線 · 入口資料暫存本機'
    : '本機離線測試模式';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-[#E5E1D8]">
      {/* 行動版抽屜頂部標題 */}
      <div className="flex lg:hidden h-[60px] items-center justify-between px-4 border-b border-[#E5E1D8]">
        <div className="flex items-center gap-2.5 text-sm font-bold text-[#1F2421]">
          <BrandMark className="w-8 h-8 shrink-0" />
          <span>LTPS 系統入口</span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="關閉導覽選單"
          className="min-h-[38px] min-w-[38px] flex items-center justify-center text-[#5B6660] hover:text-[#1F2421] rounded-lg"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-3.5 overflow-y-auto divide-y divide-[#F0ECE3]" aria-label="主要導覽">
        {SIDEBAR_GROUPS.map((group, idx) => (
          <div
            key={group.title}
            className={`space-y-1 ${idx === 0 ? 'pb-3' : 'py-3'}`}
          >
            <p className="px-2.5 pb-1 text-[11px] font-semibold tracking-[0.08em] text-[#8E9893]">
              {group.title}
            </p>
            {group.items.map(renderNavButton)}
          </div>
        ))}
      </nav>

      {/* 極簡左下角（版本號可點擊直達版本日誌） */}
      <div className="px-3.5 py-3 border-t border-[#ECE8DF] space-y-2.5">
        <PWAInstallButton variant="sidebar" onInstalled={onPwaInstalled} />

        {!isSsoLive && (
          <div>
            <label htmlFor="quick-account-switch" className="block text-[11px] text-[#8E9893] mb-1">
              離線測試身分預覽
            </label>
            <select
              id="quick-account-switch"
              value={currentUser.uid}
              onChange={(e) => {
                onSwitchAccount(e.target.value);
                onCloseMobile();
              }}
              className="w-full h-8 px-2 text-xs font-medium text-[#1F2421] bg-[#FAF8F4] border border-[#E5E1D8] rounded-lg focus:border-[#1F5F52] focus:bg-white transition-colors"
            >
              {activeAccounts.map((acc) => (
                <option key={acc.uid} value={acc.uid}>
                  {acc.name}（{ROLE_LABELS[acc.role]}）
                </option>
              ))}
            </select>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            onSelectSection('changelog');
            onCloseMobile();
          }}
          title={`${statusTooltip}（點擊檢視版本日誌）`}
          className="w-full flex items-center justify-between gap-2 text-[11px] text-[#8E9893] hover:text-[#1F5F52] pt-0.5 transition-colors text-left"
        >
          <span className="truncate">
            系統版本 {PORTAL_VERSION} · {PORTAL_UPDATED_DATE}
          </span>
          <span className="inline-flex items-center gap-1 shrink-0" aria-label={statusTooltip}>
            <span
              className={`w-2 h-2 rounded-full ${
                isSsoLive ? 'bg-[#1F5F52]' : 'bg-amber-400'
              }`}
            />
            {isSsoLive && portalCloudSynced && (
              <span className="w-2 h-2 rounded-full bg-[#3B82F6]" />
            )}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-56 lg:shrink-0 lg:sticky lg:top-[60px] lg:h-[calc(100vh-60px)]">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1F2421]/35 transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[85vw] h-full shadow-xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
