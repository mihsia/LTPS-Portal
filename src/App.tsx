import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, LogOut, Menu, Plus, Search } from 'lucide-react';
import { AccountControlView } from './components/AccountControlView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AnnouncementsView } from './components/AnnouncementsView';
import { AppLauncherView } from './components/AppLauncherView';
import { AppRegistryView } from './components/AppRegistryView';
import { AuditLogView } from './components/AuditLogView';
import { BrandMark } from './components/BrandMark';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { LoginGateView } from './components/LoginGateView';
import { ManualView } from './components/ManualView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { Sidebar } from './components/Sidebar';
import { SsoIntegrationView } from './components/SsoIntegrationView';
import {
  DEFAULT_ACCOUNTS,
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_APPS,
  DEFAULT_AUDIT_LOGS,
  DEFAULT_MANUAL_ARTICLES,
  DEFAULT_SDK_CONFIG,
  ROLE_LABELS,
} from './data/defaultPortalData';
import {
  completeAccountHubSsoCallback,
  consumeSsoCallbackFromUrl,
  getRuntimeAuthConfig,
  signOutAccountHub,
  subscribeFirebaseSsoAuth,
  type VerifiedSsoSession,
} from './lib/accountHubAuth';
import {
  AuditLogCategory,
  AuditLogEntry,
  LtpsSdkConfig,
  ManualArticle,
  PortalAnnouncement,
  PortalApp,
  PortalNavSection,
  PortalUserAccount,
  UserRole,
} from './types/portal';

const STORAGE_KEYS = {
  apps: 'ltps_portal_apps_v2',
  accounts: 'ltps_portal_accounts_v2',
  auditLogs: 'ltps_portal_audit_logs_v2',
  manual: 'ltps_portal_manual_v2',
  pinned: 'ltps_portal_pinned_v2',
  announcements: 'ltps_portal_announcements_v2',
  sdkConfig: 'ltps_portal_sdk_config_v2',
  visits: 'ltps_portal_recent_visits_v2',
};

const ADMIN_ONLY_SECTIONS: PortalNavSection[] = [
  'dashboard',
  'registry',
  'accounts',
  'audit',
  'announcements',
  'integration',
];

const SECTION_TITLES: Record<PortalNavSection, string> = {
  launcher: '應用總覽',
  manual: '操作手冊',
  dashboard: '管理總覽',
  registry: '系統註冊表',
  accounts: '帳號權限控管',
  audit: '系統日誌',
  announcements: '公告管理',
  integration: 'SSO 串接設定',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function formatNowTimestamp(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
}

export default function App() {
  const [apps, setApps] = useState<PortalApp[]>(() =>
    readStorage(STORAGE_KEYS.apps, DEFAULT_APPS)
  );
  const [accounts, setAccounts] = useState<PortalUserAccount[]>(() =>
    readStorage(STORAGE_KEYS.accounts, DEFAULT_ACCOUNTS)
  );
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() =>
    readStorage(STORAGE_KEYS.auditLogs, DEFAULT_AUDIT_LOGS)
  );
  const [manualArticles, setManualArticles] = useState<ManualArticle[]>(() =>
    readStorage(STORAGE_KEYS.manual, DEFAULT_MANUAL_ARTICLES)
  );
  const [pinnedIds, setPinnedIds] = useState<string[]>(() =>
    readStorage(
      STORAGE_KEYS.pinned,
      DEFAULT_APPS.map((a) => a.appId)
    )
  );
  const [announcements, setAnnouncements] = useState<PortalAnnouncement[]>(() =>
    readStorage(STORAGE_KEYS.announcements, DEFAULT_ANNOUNCEMENTS)
  );
  const [sdkConfig, setSdkConfig] = useState<LtpsSdkConfig>(() =>
    readStorage(STORAGE_KEYS.sdkConfig, DEFAULT_SDK_CONFIG)
  );
  const [recentVisits, setRecentVisits] = useState<Record<string, string>>(() =>
    readStorage(STORAGE_KEYS.visits, {})
  );

  // Authenticated session is held strictly in memory (never auto-logged-in or stored in localStorage)
  const [verifiedSession, setVerifiedSession] = useState<VerifiedSsoSession | null>(null);
  const [impersonatedUid, setImpersonatedUid] = useState<string | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeSection, setActiveSection] = useState<PortalNavSection>('launcher');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [createAppSignal, setCreateAppSignal] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const runtimeAuthConfig = useMemo(() => getRuntimeAuthConfig(sdkConfig), [sdkConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.apps, JSON.stringify(apps));
      window.localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
      window.localStorage.setItem(STORAGE_KEYS.auditLogs, JSON.stringify(auditLogs));
      window.localStorage.setItem(STORAGE_KEYS.manual, JSON.stringify(manualArticles));
      window.localStorage.setItem(STORAGE_KEYS.pinned, JSON.stringify(pinnedIds));
      window.localStorage.setItem(STORAGE_KEYS.announcements, JSON.stringify(announcements));
      window.localStorage.setItem(STORAGE_KEYS.sdkConfig, JSON.stringify(sdkConfig));
      window.localStorage.setItem(STORAGE_KEYS.visits, JSON.stringify(recentVisits));
    } catch {
      // Ignore storage quota issues
    }
  }, [
    apps,
    accounts,
    auditLogs,
    manualArticles,
    pinnedIds,
    announcements,
    sdkConfig,
    recentVisits,
  ]);

  // Clear legacy unauthenticated auto-session key if present from earlier builds
  useEffect(() => {
    try {
      window.localStorage.removeItem('ltps_portal_session_uid_v2');
    } catch {
      // Ignore
    }
  }, []);

  // Bootstrap real Account Hub SSO callback & Firebase Auth state
  useEffect(() => {
    let active = true;
    let unsubscribe: () => void = () => {};

    const initAuth = async () => {
      setAuthChecking(true);
      const callback = consumeSsoCallbackFromUrl();
      if (callback) {
        const result = await completeAccountHubSsoCallback(runtimeAuthConfig, callback);
        if (active && !result.ok) {
          setAuthError(result.error ?? 'Account Hub 單一登入驗證失敗。');
        }
      }

      if (!runtimeAuthConfig.isFirebaseConfigured) {
        if (active) setAuthChecking(false);
        return;
      }

      unsubscribe = subscribeFirebaseSsoAuth(runtimeAuthConfig, accounts, (session) => {
        if (!active) return;
        if (session && session.user.status === 'suspended') {
          setVerifiedSession(null);
          setAuthError('此帳號目前處於「已停用」狀態，請聯繫資訊組管理員。');
          setAuthChecking(false);
          return;
        }
        setVerifiedSession(session);
        setAuthChecking(false);
      });
    };

    void initAuth();

    return () => {
      active = false;
      unsubscribe();
    };
  }, [runtimeAuthConfig]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Effective user supports Admin-only view preview while preserving real verified identity
  const realUser = verifiedSession?.user ?? null;
  const currentUser = useMemo(() => {
    if (!realUser) return null;
    if (realUser.role === 'admin' && impersonatedUid) {
      const target = accounts.find((a) => a.uid === impersonatedUid && a.status === 'active');
      if (target) return target;
    }
    return realUser;
  }, [realUser, impersonatedUid, accounts]);

  const appendAuditLog = useCallback(
    (params: {
      category: AuditLogCategory;
      action: string;
      target: string;
      detail: string;
      outcome?: AuditLogEntry['outcome'];
      actorOverride?: PortalUserAccount;
    }) => {
      const actor = params.actorOverride ?? realUser;
      const entry: AuditLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: formatNowTimestamp(),
        category: params.category,
        action: params.action,
        actorName: actor?.name ?? '未登入訪客',
        actorEmail: actor?.email ?? 'anonymous',
        actorRole: actor?.role ?? 'staff',
        target: params.target,
        detail: params.detail,
        outcome: params.outcome ?? 'success',
      };
      setAuditLogs((prev) => [entry, ...prev].slice(0, 200));
    },
    [realUser]
  );

  const isAdmin = currentUser?.role === 'admin';

  // Hard UI route guard preventing non-admin access to management sections
  const safeSelectSection = useCallback(
    (next: PortalNavSection) => {
      if (!isAdmin && ADMIN_ONLY_SECTIONS.includes(next)) {
        appendAuditLog({
          category: 'auth',
          action: '越權存取遭攔截',
          target: next,
          detail: '非管理員帳號嘗試進入管理控制台頁面，系統已自動導回應用總覽。',
          outcome: 'blocked',
        });
        setActiveSection('launcher');
        setToastMessage('您目前為一般使用者權限，無法進入管理控制台。');
        return;
      }
      setActiveSection(next);
    },
    [isAdmin, appendAuditLog]
  );

  const authorizedApps = useMemo(() => {
    if (!currentUser) return [];
    return apps.filter(
      (app) =>
        app.allowedRoles.includes(currentUser.role) ||
        currentUser.extraAppIds.includes(app.appId)
    );
  }, [apps, currentUser]);

  const activeNoticeCount = useMemo(
    () => announcements.filter((a) => a.active).length,
    [announcements]
  );

  // Only callable when VITE_ENABLE_LOCAL_PREVIEW === 'true'
  const handleLocalPreviewSignIn = (account: PortalUserAccount) => {
    if (!runtimeAuthConfig.isLocalPreviewEnabled) {
      return { ok: false, message: '正式環境僅允許透過 Account Hub 單一登入。' };
    }
    if (account.status !== 'active') {
      appendAuditLog({
        category: 'auth',
        action: '登入遭拒（帳號停用）',
        target: sdkConfig.portalAppId,
        detail: `已停用帳號 ${account.email} 嘗試登入入口系統，已依控管規則封鎖。`,
        outcome: 'blocked',
        actorOverride: account,
      });
      return { ok: false, message: '此帳號目前處於「已停用」狀態，請聯繫資訊組管理員重新啟用。' };
    }

    const now = formatNowTimestamp();
    setAccounts((prev) =>
      prev.map((a) => (a.uid === account.uid ? { ...a, lastLoginAt: now } : a))
    );
    setVerifiedSession({
      user: { ...account, lastLoginAt: now },
      idToken: null,
      source: 'local-preview',
    });
    setImpersonatedUid(null);
    setAuthError(null);
    setActiveSection('launcher');
    appendAuditLog({
      category: 'auth',
      action: '開發預覽登入',
      target: sdkConfig.portalAppId,
      detail: `${account.name}（${ROLE_LABELS[account.role]}）以本機開發預覽模式進入。`,
      actorOverride: account,
    });
    setToastMessage(`歡迎回來，${account.name}`);
    return { ok: true };
  };

  const handleAdminPreviewSwitch = (uid: string) => {
    if (realUser?.role !== 'admin') return;
    if (uid === realUser.uid) {
      setImpersonatedUid(null);
      setToastMessage('已恢復系統管理員視角');
      return;
    }
    const target = accounts.find((a) => a.uid === uid && a.status === 'active');
    if (!target) return;
    setImpersonatedUid(target.uid);
    setActiveSection('launcher');
    setToastMessage(`已切換預覽視角：${target.name}（${ROLE_LABELS[target.role]}）`);
  };

  const handleSignOut = async () => {
    if (realUser) {
      appendAuditLog({
        category: 'auth',
        action: '登出入口系統',
        target: sdkConfig.portalAppId,
        detail: `${realUser.name} 已主動登出並清除驗證工作階段。`,
      });
    }
    await signOutAccountHub(runtimeAuthConfig);
    setVerifiedSession(null);
    setImpersonatedUid(null);
    setPaletteOpen(false);
    setActiveSection('launcher');
  };

  const handleTogglePin = (appId: string) => {
    setPinnedIds((prev) =>
      prev.includes(appId) ? prev.filter((id) => id !== appId) : [...prev, appId]
    );
  };

  const handleRecordVisit = (appId: string) => {
    const targetApp = apps.find((a) => a.appId === appId);
    const now = new Date();
    const formatted = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setRecentVisits((prev) => ({ ...prev, [appId]: formatted }));
    appendAuditLog({
      category: 'app',
      action: '開啟子系統',
      target: appId,
      detail: `由入口開啟「${targetApp?.name ?? appId}」。`,
    });
  };

  const handleSaveApp = (nextApp: PortalApp, originalAppId?: string) => {
    setApps((prev) => {
      if (originalAppId) {
        return prev.map((item) => (item.appId === originalAppId ? nextApp : item));
      }
      return [...prev, nextApp];
    });
    if (originalAppId && originalAppId !== nextApp.appId) {
      setPinnedIds((prev) =>
        prev.map((id) => (id === originalAppId ? nextApp.appId : id))
      );
    }
    appendAuditLog({
      category: 'app',
      action: originalAppId ? '更新系統註冊設定' : '註冊新系統',
      target: nextApp.appId,
      detail: `${originalAppId ? '更新' : '新增'}系統「${nextApp.name}」（Firebase: ${nextApp.firebaseProjectId}）。`,
    });
  };

  const handleDeleteApp = (appId: string) => {
    const target = apps.find((a) => a.appId === appId);
    setApps((prev) => prev.filter((item) => item.appId !== appId));
    setPinnedIds((prev) => prev.filter((id) => id !== appId));
    appendAuditLog({
      category: 'app',
      action: '移除已註冊系統',
      target: appId,
      detail: `已從入口註冊表移除「${target?.name ?? appId}」。`,
      outcome: 'warning',
    });
  };

  const handleImportApps = (imported: PortalApp[]) => {
    setApps(imported);
    appendAuditLog({
      category: 'app',
      action: '匯入系統註冊表',
      target: 'registry.json',
      detail: `透過 JSON 批次匯入 ${imported.length} 筆系統資料。`,
    });
  };

  const handleSaveAccount = (account: PortalUserAccount, isNew: boolean) => {
    setAccounts((prev) =>
      isNew ? [account, ...prev] : prev.map((a) => (a.uid === account.uid ? account : a))
    );
    appendAuditLog({
      category: 'account',
      action: isNew ? '新增使用者帳號' : '更新帳號與授權',
      target: account.email,
      detail: `${account.name}（${ROLE_LABELS[account.role]} · ${account.status === 'active' ? '啟用中' : '已停用'}）。`,
    });
  };

  const handleToggleAccountStatus = (uid: string) => {
    const target = accounts.find((a) => a.uid === uid);
    if (!target) return;
    const nextStatus = target.status === 'active' ? 'suspended' : 'active';
    setAccounts((prev) =>
      prev.map((a) => (a.uid === uid ? { ...a, status: nextStatus } : a))
    );
    appendAuditLog({
      category: 'account',
      action: nextStatus === 'suspended' ? '停用帳號' : '重新啟用帳號',
      target: target.email,
      detail: `將 ${target.name} 的存取狀態變更為「${nextStatus === 'active' ? '啟用中' : '已停用'}」。`,
      outcome: nextStatus === 'suspended' ? 'warning' : 'success',
    });
    setToastMessage(
      nextStatus === 'suspended'
        ? `已停用帳號「${target.name}」`
        : `已重新啟用帳號「${target.name}」`
    );
  };

  const handleDeleteAccount = (uid: string) => {
    const target = accounts.find((a) => a.uid === uid);
    setAccounts((prev) => prev.filter((a) => a.uid !== uid));
    appendAuditLog({
      category: 'account',
      action: '刪除使用者帳號',
      target: target?.email ?? uid,
      detail: `已從帳號控管名冊移除「${target?.name ?? uid}」。`,
      outcome: 'warning',
    });
  };

  const handleToggleRoleAppAccess = (appId: string, role: UserRole) => {
    const target = apps.find((a) => a.appId === appId);
    if (!target) return;
    const currentlyAllowed = target.allowedRoles.includes(role);
    const nextRoles = currentlyAllowed
      ? target.allowedRoles.filter((r) => r !== role)
      : [...target.allowedRoles, role];
    setApps((prev) =>
      prev.map((a) => (a.appId === appId ? { ...a, allowedRoles: nextRoles } : a))
    );
    appendAuditLog({
      category: 'account',
      action: '調整角色權限矩陣',
      target: `${appId}:${role}`,
      detail: `${currentlyAllowed ? '移除' : '授予'}「${ROLE_LABELS[role]}」存取「${target.name}」之權限。`,
    });
    setToastMessage(
      `已${currentlyAllowed ? '取消' : '開啟'}「${ROLE_LABELS[role]}」對「${target.name}」的權限`
    );
  };

  const handleQuickRegisterClick = () => {
    if (!isAdmin) return;
    setActiveSection('registry');
    setCreateAppSignal((n) => n + 1);
  };

  const handleResetDefaults = () => {
    setApps(DEFAULT_APPS);
    setAccounts(DEFAULT_ACCOUNTS);
    setManualArticles(DEFAULT_MANUAL_ARTICLES);
    setPinnedIds(DEFAULT_APPS.map((a) => a.appId));
    setAnnouncements(DEFAULT_ANNOUNCEMENTS);
    setSdkConfig(DEFAULT_SDK_CONFIG);
    setRecentVisits({});
    appendAuditLog({
      category: 'sso',
      action: '還原預設系統設定',
      target: 'ltps-portal',
      detail: '已將系統清單、帳號與 SSO 設定重設為初始值。',
      outcome: 'warning',
    });
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3 px-4">
        <BrandMark className="w-12 h-12" />
        <p className="text-sm font-medium text-slate-600">正在驗證 Account Hub 登入狀態...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginGateView
          accounts={accounts}
          runtimeConfig={runtimeAuthConfig}
          authError={authError}
          onLocalPreviewSignIn={
            runtimeAuthConfig.isLocalPreviewEnabled ? handleLocalPreviewSignIn : undefined
          }
        />
        <OfflineIndicator />
      </>
    );
  }

  // Standard User Shell: Minimal distraction-free top-bar portal (no admin sidebar or controls)
  if (!isAdmin) {
    const effectiveSection = activeSection === 'manual' ? 'manual' : 'launcher';
    const isAdminPreviewing = realUser?.role === 'admin' && Boolean(impersonatedUid);

    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
        {isAdminPreviewing && (
          <div className="bg-slate-900 text-white text-xs px-4 py-2 flex items-center justify-between gap-3">
            <span>
              管理員權限預覽中：目前正以「{currentUser.name}（{ROLE_LABELS[currentUser.role]}）」視角檢視
            </span>
            <button
              type="button"
              onClick={() => setImpersonatedUid(null)}
              className="px-2.5 py-1 text-xs font-semibold bg-white text-slate-900 rounded hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              返回管理員視角
            </button>
          </div>
        )}

        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-xs border-b border-slate-200">
          <div className="h-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => safeSelectSection('launcher')}
              className="flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
            >
              <BrandMark className="w-7 h-7 shrink-0" />
              <span>LTPS 系統入口</span>
            </button>

            <nav
              aria-label="使用者導覽"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
            >
              <button
                type="button"
                onClick={() => safeSelectSection('launcher')}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  effectiveSection === 'launcher'
                    ? 'text-slate-900 font-semibold'
                    : 'hover:text-slate-900'
                }`}
              >
                應用總覽
              </button>
              <button
                type="button"
                onClick={() => safeSelectSection('manual')}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  effectiveSection === 'manual'
                    ? 'text-slate-900 font-semibold'
                    : 'hover:text-slate-900'
                }`}
              >
                操作手冊
              </button>
              <a
                href={sdkConfig.hubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 hover:text-slate-900 transition-colors"
              >
                <span>帳號中心</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden sm:inline text-xs text-slate-500 whitespace-nowrap">
                {currentUser.name} · {currentUser.department}
              </span>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex min-h-[38px] items-center gap-1.5 px-3.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>登出</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:py-8 space-y-6">
          {effectiveSection === 'launcher' ? (
            <>
              <AppLauncherView
                apps={authorizedApps}
                pinnedIds={pinnedIds}
                recentVisits={recentVisits}
                announcements={announcements}
                sdkConfig={sdkConfig}
                isAdmin={false}
                onTogglePin={handleTogglePin}
                onRecordVisit={handleRecordVisit}
                onOpenRegistry={() => safeSelectSection('launcher')}
                onNotify={setToastMessage}
              />
              <div className="pt-2 flex justify-start">
                <PWAInstallButton
                  variant="inline"
                  onInstalled={() => setToastMessage('已安裝 LTPS 系統入口應用程式')}
                />
              </div>
            </>
          ) : (
            <ManualView
              articles={manualArticles}
              isAdmin={false}
              onAddArticle={() => undefined}
              onDeleteArticle={() => undefined}
              onNotify={setToastMessage}
            />
          )}
        </main>

        <MobileBottomNav
          activeSection={effectiveSection}
          isAdmin={false}
          onSelectSection={safeSelectSection}
          onOpenDrawer={() => undefined}
          onSignOut={() => void handleSignOut()}
        />

        <CommandPaletteModal
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          apps={authorizedApps}
          sdkConfig={sdkConfig}
          isAdmin={false}
          onRecordVisit={handleRecordVisit}
          onNavigate={safeSelectSection}
        />

        <OfflineIndicator />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 lg:bottom-5 right-4 z-50 px-4 py-2.5 text-xs font-medium text-white bg-slate-900 rounded-lg shadow-lg"
          >
            {toastMessage}
          </div>
        )}
      </div>
    );
  }

  // Administrator Shell: Full workspace sidebar separating Personal Launcher & Management Console
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={safeSelectSection}
        currentUser={currentUser}
        accounts={accounts}
        onSwitchAccount={handleAdminPreviewSwitch}
        onSignOut={() => void handleSignOut()}
        appCount={authorizedApps.length}
        activeNoticeCount={activeNoticeCount}
        auditCount={auditLogs.length}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onPwaInstalled={() => setToastMessage('已安裝 LTPS 系統入口應用程式')}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-[52px] lg:h-14 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="開啟導覽選單"
              className="lg:hidden min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav aria-label="目前位置" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap hidden sm:inline">
                LTPS 入口
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {SECTION_TITLES[activeSection]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="開啟快速搜尋"
              className="inline-flex min-h-[38px] items-center gap-2 px-3 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">快速啟動</span>
              <kbd className="hidden md:inline font-mono text-[11px] text-slate-400">⌘K</kbd>
            </button>

            <button
              type="button"
              onClick={handleQuickRegisterClick}
              className="inline-flex min-h-[38px] items-center gap-1.5 px-3.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>註冊新系統</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:py-8">
          {activeSection === 'launcher' && (
            <AppLauncherView
              apps={authorizedApps}
              pinnedIds={pinnedIds}
              recentVisits={recentVisits}
              announcements={announcements}
              sdkConfig={sdkConfig}
              isAdmin
              onTogglePin={handleTogglePin}
              onRecordVisit={handleRecordVisit}
              onOpenRegistry={() => safeSelectSection('registry')}
              onNotify={setToastMessage}
            />
          )}

          {activeSection === 'dashboard' && (
            <AdminDashboardView
              apps={apps}
              accounts={accounts}
              auditLogs={auditLogs}
              announcements={announcements}
              onNavigate={safeSelectSection}
              onQuickRegisterApp={handleQuickRegisterClick}
            />
          )}

          {activeSection === 'manual' && (
            <ManualView
              articles={manualArticles}
              isAdmin
              onAddArticle={(article) => {
                setManualArticles((prev) => [article, ...prev]);
                appendAuditLog({
                  category: 'announcement',
                  action: '新增操作手冊條目',
                  target: article.chapter,
                  detail: `新增手冊條目「${article.title}」。`,
                });
              }}
              onDeleteArticle={(id) => {
                setManualArticles((prev) => prev.filter((item) => item.id !== id));
              }}
              onNotify={setToastMessage}
            />
          )}

          {activeSection === 'registry' && (
            <AppRegistryView
              apps={apps}
              onSaveApp={handleSaveApp}
              onDeleteApp={handleDeleteApp}
              onImportApps={handleImportApps}
              onNotify={setToastMessage}
              openCreateModalSignal={createAppSignal}
            />
          )}

          {activeSection === 'accounts' && (
            <AccountControlView
              accounts={accounts}
              apps={apps}
              currentUserUid={currentUser.uid}
              onSaveAccount={handleSaveAccount}
              onToggleAccountStatus={handleToggleAccountStatus}
              onDeleteAccount={handleDeleteAccount}
              onToggleRoleAppAccess={handleToggleRoleAppAccess}
              onNotify={setToastMessage}
            />
          )}

          {activeSection === 'audit' && (
            <AuditLogView
              logs={auditLogs}
              onClearLogs={() => setAuditLogs([])}
              onNotify={setToastMessage}
            />
          )}

          {activeSection === 'announcements' && (
            <AnnouncementsView
              announcements={announcements}
              onAddAnnouncement={(notice) => {
                setAnnouncements((prev) => [notice, ...prev]);
                appendAuditLog({
                  category: 'announcement',
                  action: '發布系統公告',
                  target: notice.id,
                  detail: `發布公告「${notice.title}」。`,
                });
              }}
              onToggleAnnouncement={(id) => {
                const target = announcements.find((a) => a.id === id);
                setAnnouncements((prev) =>
                  prev.map((item) =>
                    item.id === id ? { ...item, active: !item.active } : item
                  )
                );
                if (target) {
                  appendAuditLog({
                    category: 'announcement',
                    action: target.active ? '停用系統公告' : '啟用系統公告',
                    target: id,
                    detail: `切換公告「${target.title}」顯示狀態。`,
                  });
                }
              }}
              onDeleteAnnouncement={(id) => {
                const target = announcements.find((a) => a.id === id);
                setAnnouncements((prev) => prev.filter((item) => item.id !== id));
                appendAuditLog({
                  category: 'announcement',
                  action: '刪除系統公告',
                  target: id,
                  detail: `已刪除公告「${target?.title ?? id}」。`,
                  outcome: 'warning',
                });
              }}
              onNotify={setToastMessage}
            />
          )}

          {activeSection === 'integration' && (
            <SsoIntegrationView
              sdkConfig={sdkConfig}
              apps={apps}
              onSaveConfig={(nextConfig) => {
                setSdkConfig(nextConfig);
                appendAuditLog({
                  category: 'sso',
                  action: '更新 SSO 串接設定',
                  target: nextConfig.portalAppId,
                  detail: `更新 Account Hub (${nextConfig.hubUrl}) 與 Firebase 專案 ${nextConfig.firebaseProjectId}。`,
                });
              }}
              onSyncRemoteApps={(syncedApps) => {
                setApps(syncedApps);
                appendAuditLog({
                  category: 'sso',
                  action: '同步遠端系統清單',
                  target: sdkConfig.registryEndpoint,
                  detail: `從 Account Hub 成功同步 ${syncedApps.length} 個系統。`,
                });
              }}
              onResetDefaults={handleResetDefaults}
              onNotify={setToastMessage}
            />
          )}
        </main>
      </div>

      <MobileBottomNav
        activeSection={activeSection}
        isAdmin
        onSelectSection={safeSelectSection}
        onOpenDrawer={() => setMobileNavOpen(true)}
        onSignOut={() => void handleSignOut()}
      />

      <CommandPaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        apps={authorizedApps}
        sdkConfig={sdkConfig}
        isAdmin
        onRecordVisit={handleRecordVisit}
        onNavigate={safeSelectSection}
      />

      <OfflineIndicator />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-5 right-4 z-50 px-4 py-2.5 text-xs font-medium text-white bg-slate-900 rounded-lg shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
