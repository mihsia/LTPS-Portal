import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { Loader2, LogOut, Menu, Search } from 'lucide-react';
import { AccountControlView } from './components/AccountControlView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AnnouncementsView } from './components/AnnouncementsView';
import { AppLauncherView } from './components/AppLauncherView';
import { AppRegistryView } from './components/AppRegistryView';
import { AuditLogView } from './components/AuditLogView';
import { BrandMark } from './components/BrandMark';
import { ChangelogView } from './components/ChangelogView';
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
  DEFAULT_HUB_URL_FROM_ENV,
  DEFAULT_PORTAL_APP_ID_FROM_ENV,
  FIREBASE_ENV_STATUS,
  hubAuth,
  hubDb,
  isHubFirebaseConfigured,
} from './lib/firebase';
import {
  callGetMyAccess,
  callListHubAccounts,
  canUserAccessHubApp,
  exchangePortalCustomToken,
  isPortalAdminAccount,
  mapHubAccountToPortalUser,
  mergeHubAppsWithPortalMeta,
  signOutAllFirebase,
  type HubAccountRecord,
  type HubAppDefinition,
} from './services/accountHubClient';
import {
  appendPortalAuditLogToCloud,
  deletePortalAnnouncementFromCloud,
  deletePortalAppMetaFromCloud,
  deletePortalManualFromCloud,
  loadPortalCloudData,
  replacePortalAppsMetaInCloud,
  savePortalAnnouncementToCloud,
  savePortalAppMetaToCloud,
  savePortalManualToCloud,
  savePortalUserPrefsToCloud,
} from './services/portalFirestore';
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
  sessionUid: 'ltps_portal_session_uid_v2',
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
  launcher: '應用啟動器',
  manual: '操作手冊',
  changelog: '版本日誌',
  dashboard: '管理總覽',
  registry: '系統註冊表管理',
  accounts: '帳號權限控管',
  audit: '稽核日誌',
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
  const [sessionUid, setSessionUid] = useState<string | null>(() =>
    isHubFirebaseConfigured
      ? null
      : readStorage<string | null>(STORAGE_KEYS.sessionUid, DEFAULT_ACCOUNTS[0].uid)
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
  const [sdkConfig, setSdkConfig] = useState<LtpsSdkConfig>(() => {
    const saved = readStorage(STORAGE_KEYS.sdkConfig, DEFAULT_SDK_CONFIG);
    return {
      ...DEFAULT_SDK_CONFIG,
      ...saved,
      hubUrl: saved.hubUrl || DEFAULT_HUB_URL_FROM_ENV,
      portalAppId:
        saved.portalAppId === 'ltps-portal'
          ? DEFAULT_PORTAL_APP_ID_FROM_ENV
          : saved.portalAppId || DEFAULT_PORTAL_APP_ID_FROM_ENV,
      firebaseProjectId:
        FIREBASE_ENV_STATUS.portalProjectId ||
        saved.firebaseProjectId ||
        DEFAULT_SDK_CONFIG.firebaseProjectId,
    };
  });
  const [recentVisits, setRecentVisits] = useState<Record<string, string>>(() =>
    readStorage(STORAGE_KEYS.visits, {})
  );

  // Firebase 雙專案真實 SSO 狀態
  const [authLoading, setAuthLoading] = useState<boolean>(isHubFirebaseConfigured);
  const [hubUser, setHubUser] = useState<User | null>(null);
  const [hubAccount, setHubAccount] = useState<HubAccountRecord | null>(null);
  const [hubApps, setHubApps] = useState<HubAppDefinition[]>([]);
  const [hubAuthError, setHubAuthError] = useState<string | null>(null);
  const [portalCloudUid, setPortalCloudUid] = useState<string | null>(null);
  const [portalCloudStatus, setPortalCloudStatus] = useState<{
    connected: boolean;
    message: string;
  }>({
    connected: false,
    message: FIREBASE_ENV_STATUS.portalConfigured
      ? '登入 Account Hub 後自動換發 ltps-portal 跨專案憑證並同步資料。'
      : '尚未設定獨立 ltps-portal Firebase 變數（VITE_FIREBASE_*），目前使用本機儲存。',
  });

  const [activeSection, setActiveSection] = useState<PortalNavSection>('launcher');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [createAppSignal, setCreateAppSignal] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const appsRef = useRef(apps);
  appsRef.current = apps;
  const sdkConfigRef = useRef(sdkConfig);
  sdkConfigRef.current = sdkConfig;

  const hydrateFromHub = useCallback(
    async (
      fbUser: User,
      forceTokenRefresh = false
    ): Promise<{ ok: boolean; message: string }> => {
      try {
        if (forceTokenRefresh) {
          await fbUser.getIdToken(true);
        }
        const accessRes = await callGetMyAccess(null);
        if (accessRes.claimsSynced) {
          await fbUser.getIdToken(true);
        }

        const account = accessRes.exists ? accessRes.account : null;
        if (!account) {
          setHubAccount(null);
          setHubApps([]);
          setPortalCloudUid(null);
          setHubAuthError('此帳號尚未於利澤國小帳號中心建檔，請聯絡系統管理員。');
          await signOutAllFirebase();
          return { ok: false, message: '找不到對應的校務帳號權限資料。' };
        }

        if (account.globalStatus !== 'active') {
          setHubAccount(null);
          setHubApps([]);
          setPortalCloudUid(null);
          setHubAuthError('此帳號已全校停用，請聯絡系統管理員。');
          await signOutAllFirebase();
          return { ok: false, message: '此帳號已全校停用。' };
        }

        const portalAppId = sdkConfigRef.current.portalAppId || DEFAULT_PORTAL_APP_ID_FROM_ENV;
        if (account.apps?.[portalAppId]?.status === 'disabled') {
          setHubAccount(null);
          setHubApps([]);
          setPortalCloudUid(null);
          setHubAuthError('此帳號的系統入口權限已停用，請聯絡系統管理員。');
          await signOutAllFirebase();
          return { ok: false, message: '此帳號的系統入口權限已停用。' };
        }

        const remoteHubApps = accessRes.apps ?? [];
        const adminFlag = isPortalAdminAccount(account, portalAppId);
        setHubAuthError(null);
        setHubAccount(account);
        setHubApps(remoteHubApps);

        // 換發獨立 ltps-portal Firebase 專案的 Custom Token 並載入 Firestore 雲端資料
        let cloudAppsMeta: PortalApp[] = appsRef.current;
        if (FIREBASE_ENV_STATUS.portalConfigured) {
          const broker = await exchangePortalCustomToken(portalAppId);
          if (broker.ok) {
            const targetUid = broker.uid || account.uid;
            setPortalCloudUid(targetUid);
            const cloud = await loadPortalCloudData(targetUid, adminFlag);
            if (cloud.ok && cloud.data) {
              setPortalCloudStatus({
                connected: true,
                message: `已透過跨專案 Custom Token 連線至 ${broker.targetProjectId || FIREBASE_ENV_STATUS.portalProjectId} Firestore。`,
              });
              if (cloud.data.announcements) {
                setAnnouncements(cloud.data.announcements);
              }
              if (cloud.data.manualArticles) {
                setManualArticles(cloud.data.manualArticles);
              }
              if (cloud.data.auditLogs) {
                setAuditLogs(cloud.data.auditLogs);
              }
              if (cloud.data.pinnedIds) {
                setPinnedIds(cloud.data.pinnedIds);
              }
              if (cloud.data.recentVisits) {
                setRecentVisits(cloud.data.recentVisits);
              }
              if (cloud.data.appsMeta) {
                cloudAppsMeta = cloud.data.appsMeta;
              }
            } else {
              setPortalCloudStatus({
                connected: false,
                message:
                  cloud.error ||
                  '已完成 Custom Token 換證，但無法讀取 ltps-portal Firestore（請確認已建立資料庫與部署 firestore.rules）。',
              });
            }
          } else {
            setPortalCloudUid(null);
            setPortalCloudStatus({
              connected: false,
              message:
                broker.errorMessage ||
                '尚未完成 ltps-portal 跨專案換證，暫以本機儲存模式運作。',
            });
          }
        }

        const mergedApps = mergeHubAppsWithPortalMeta(
          remoteHubApps,
          cloudAppsMeta,
          sdkConfigRef.current.hubUrl,
          portalAppId
        );
        setApps(mergedApps);

        // 若為校級超級管理員，順便同步 Account Hub 全校帳號名冊供總覽檢視
        if (account.isSuperAdmin) {
          void callListHubAccounts()
            .then((res) => {
              const mapped = res.accounts.map((acc) =>
                mapHubAccountToPortalUser(acc, portalAppId)
              );
              if (mapped.length > 0) setAccounts(mapped);
            })
            .catch(() => {
              // 無法讀取全校名冊時不影響入口主流程
            });
        } else {
          setAccounts([mapHubAccountToPortalUser(account, portalAppId)]);
        }

        return {
          ok: true,
          message: `已從 Account Hub 同步 ${remoteHubApps.length} 個系統與權限設定。`,
        };
      } catch (err: unknown) {
        const e = err as { message?: string };
        const msg =
          e?.message || '無法連線至 Account Hub 驗證權限，請確認網路與專案設定。';
        setHubAuthError(msg);
        return { ok: false, message: msg };
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!isHubFirebaseConfigured || !hubAuth) {
      setAuthLoading(false);
      return;
    }

    let cancelled = false;
    let docUnsub: (() => void) | null = null;
    let lastClaimsVersion: number | null = null;

    const authUnsub = onAuthStateChanged(hubAuth, (fbUser) => {
      docUnsub?.();
      docUnsub = null;
      lastClaimsVersion = null;

      if (cancelled) return;
      setHubUser(fbUser);

      if (!fbUser) {
        setHubAccount(null);
        setHubApps([]);
        setPortalCloudUid(null);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      void hydrateFromHub(fbUser, false);

      if (hubDb) {
        docUnsub = onSnapshot(
          doc(hubDb, 'accounts', fbUser.uid),
          (snap) => {
            if (cancelled || !snap.exists()) return;
            const data = snap.data() as { claimsVersion?: number };
            const nextVer =
              typeof data.claimsVersion === 'number' ? data.claimsVersion : 1;
            if (lastClaimsVersion !== null && nextVer !== lastClaimsVersion) {
              void hydrateFromHub(fbUser, true);
            }
            lastClaimsVersion = nextVer;
          },
          () => {
            // 即時監聽失敗時不影響主流程
          }
        );
      }
    });

    return () => {
      cancelled = true;
      docUnsub?.();
      authUnsub();
    };
  }, [hydrateFromHub]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.apps, JSON.stringify(apps));
      window.localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
      if (!isHubFirebaseConfigured) {
        window.localStorage.setItem(
          STORAGE_KEYS.sessionUid,
          JSON.stringify(sessionUid)
        );
      }
      window.localStorage.setItem(STORAGE_KEYS.auditLogs, JSON.stringify(auditLogs));
      window.localStorage.setItem(
        STORAGE_KEYS.manual,
        JSON.stringify(manualArticles)
      );
      window.localStorage.setItem(STORAGE_KEYS.pinned, JSON.stringify(pinnedIds));
      window.localStorage.setItem(
        STORAGE_KEYS.announcements,
        JSON.stringify(announcements)
      );
      window.localStorage.setItem(STORAGE_KEYS.sdkConfig, JSON.stringify(sdkConfig));
      window.localStorage.setItem(STORAGE_KEYS.visits, JSON.stringify(recentVisits));
    } catch {
      // Ignore storage quota issues
    }
  }, [
    apps,
    accounts,
    sessionUid,
    auditLogs,
    manualArticles,
    pinnedIds,
    announcements,
    sdkConfig,
    recentVisits,
  ]);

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

  const currentUser = useMemo<PortalUserAccount | null>(() => {
    if (isHubFirebaseConfigured) {
      if (!hubAccount || hubAccount.globalStatus !== 'active') return null;
      return mapHubAccountToPortalUser(
        hubAccount,
        sdkConfig.portalAppId,
        hubUser?.photoURL ?? null
      );
    }
    if (!sessionUid) return null;
    const found = accounts.find((a) => a.uid === sessionUid);
    if (!found || found.status !== 'active') return null;
    return found;
  }, [accounts, sessionUid, hubAccount, hubUser, sdkConfig.portalAppId]);

  const appendAuditLog = useCallback(
    (params: {
      category: AuditLogCategory;
      action: string;
      target: string;
      detail: string;
      outcome?: AuditLogEntry['outcome'];
      actorOverride?: PortalUserAccount;
    }) => {
      const actor = params.actorOverride ?? currentUser;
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
      if (portalCloudStatus.connected) {
        void appendPortalAuditLogToCloud(entry).catch(() => {});
      }
    },
    [currentUser, portalCloudStatus.connected]
  );

  const isAdmin = isHubFirebaseConfigured
    ? isPortalAdminAccount(hubAccount, sdkConfig.portalAppId)
    : currentUser?.role === 'admin';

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

  const hubManagedAppIds = useMemo(() => {
    const ids = new Set<string>(['ltps-account-hub']);
    for (const a of hubApps) {
      if (a.id) ids.add(a.id);
    }
    return ids;
  }, [hubApps]);

  const authorizedApps = useMemo(() => {
    if (!currentUser) return [];
    if (isHubFirebaseConfigured && hubAccount) {
      return apps.filter((app) => {
        if (hubManagedAppIds.has(app.appId)) {
          return canUserAccessHubApp(hubAccount, app.appId, sdkConfig.portalAppId);
        }
        return (
          app.allowedRoles.includes(currentUser.role) ||
          currentUser.extraAppIds.includes(app.appId)
        );
      });
    }
    return apps.filter(
      (app) =>
        app.allowedRoles.includes(currentUser.role) ||
        currentUser.extraAppIds.includes(app.appId)
    );
  }, [apps, currentUser, hubAccount, hubManagedAppIds, sdkConfig.portalAppId]);

  const activeNoticeCount = useMemo(
    () => announcements.filter((a) => a.active).length,
    [announcements]
  );

  const handleSignIn = (account: PortalUserAccount) => {
    if (account.status !== 'active') {
      appendAuditLog({
        category: 'auth',
        action: '登入遭拒（帳號停用）',
        target: sdkConfig.portalAppId,
        detail: `已停用帳號 ${account.email} 嘗試登入入口系統，已依控管規則封鎖。`,
        outcome: 'blocked',
        actorOverride: account,
      });
      return {
        ok: false,
        message: '此帳號目前處於「已停用」狀態，請聯繫資訊組管理員重新啟用。',
      };
    }

    const now = formatNowTimestamp();
    setAccounts((prev) =>
      prev.map((a) => (a.uid === account.uid ? { ...a, lastLoginAt: now } : a))
    );
    setSessionUid(account.uid);
    setActiveSection('launcher');
    appendAuditLog({
      category: 'auth',
      action: 'SSO 登入成功',
      target: sdkConfig.portalAppId,
      detail: `${account.name}（${ROLE_LABELS[account.role]}）完成入口身分驗證。`,
      actorOverride: account,
    });
    setToastMessage(`歡迎回來，${account.name}`);
    return { ok: true };
  };

  const handleSwitchAccount = (uid: string) => {
    if (isHubFirebaseConfigured) return;
    const nextAcc = accounts.find((a) => a.uid === uid);
    if (!nextAcc) return;
    handleSignIn(nextAcc);
  };

  const handleSignOut = () => {
    if (currentUser) {
      appendAuditLog({
        category: 'auth',
        action: '登出入口系統',
        target: sdkConfig.portalAppId,
        detail: `${currentUser.name} 已主動結束登入工作階段。`,
      });
    }
    setPaletteOpen(false);
    if (isHubFirebaseConfigured) {
      void signOutAllFirebase().then(() => {
        setHubAccount(null);
        setHubApps([]);
        setPortalCloudUid(null);
      });
    } else {
      setSessionUid(null);
    }
  };

  const handleTogglePin = (appId: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(appId)
        ? prev.filter((id) => id !== appId)
        : [...prev, appId];
      if (portalCloudStatus.connected && portalCloudUid) {
        void savePortalUserPrefsToCloud(portalCloudUid, {
          pinnedIds: next,
          recentVisits,
        }).catch(() => {});
      }
      return next;
    });
  };

  const handleRecordVisit = (appId: string) => {
    const targetApp = apps.find((a) => a.appId === appId);
    const now = new Date();
    const formatted = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setRecentVisits((prev) => {
      const next = { ...prev, [appId]: formatted };
      if (portalCloudStatus.connected && portalCloudUid) {
        void savePortalUserPrefsToCloud(portalCloudUid, {
          pinnedIds,
          recentVisits: next,
        }).catch(() => {});
      }
      return next;
    });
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
    if (portalCloudStatus.connected) {
      void savePortalAppMetaToCloud(nextApp, originalAppId).catch(() => {
        setToastMessage('雲端同步系統設定失敗，請確認管理員權限與網路狀態。');
      });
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
    if (portalCloudStatus.connected) {
      void deletePortalAppMetaFromCloud(appId).catch(() => {});
    }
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
    if (portalCloudStatus.connected) {
      void replacePortalAppsMetaInCloud(imported).catch(() => {});
    }
    appendAuditLog({
      category: 'app',
      action: '匯入系統註冊表',
      target: 'registry.json',
      detail: `透過 JSON 批次匯入 ${imported.length} 筆系統資料。`,
    });
  };

  const handleSaveAccount = (account: PortalUserAccount, isNew: boolean) => {
    setAccounts((prev) =>
      isNew
        ? [account, ...prev]
        : prev.map((a) => (a.uid === account.uid ? account : a))
    );
    appendAuditLog({
      category: 'account',
      action: isNew ? '新增使用者帳號' : '更新帳號與授權',
      target: account.email,
      detail: `${account.name}（${ROLE_LABELS[account.role]} · ${account.status === 'active' ? '啟用中' : '已停用'}）。`,
    });
    if (isHubFirebaseConfigured) {
      setToastMessage('正式帳號異動請至「帳號與權限中心（Account Hub）」操作，本頁僅同步顯示。');
    }
  };

  const handleToggleAccountStatus = (uid: string) => {
    if (isHubFirebaseConfigured) {
      setToastMessage('正式帳號啟停請至「帳號與權限中心（Account Hub）」操作。');
      return;
    }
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
    if (isHubFirebaseConfigured) {
      setToastMessage('正式帳號管理請至「帳號與權限中心（Account Hub）」操作。');
      return;
    }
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
    const updatedApp = { ...target, allowedRoles: nextRoles };
    setApps((prev) => prev.map((a) => (a.appId === appId ? updatedApp : a)));
    if (portalCloudStatus.connected) {
      void savePortalAppMetaToCloud(updatedApp).catch(() => {});
    }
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
    if (!isHubFirebaseConfigured) {
      setAccounts(DEFAULT_ACCOUNTS);
      setSessionUid(DEFAULT_ACCOUNTS[0].uid);
    }
    setManualArticles(DEFAULT_MANUAL_ARTICLES);
    setPinnedIds(DEFAULT_APPS.map((a) => a.appId));
    setAnnouncements(DEFAULT_ANNOUNCEMENTS);
    setSdkConfig(DEFAULT_SDK_CONFIG);
    setRecentVisits({});
    appendAuditLog({
      category: 'sso',
      action: '還原預設系統設定',
      target: sdkConfig.portalAppId,
      detail: '已將系統清單、手冊與 SSO 設定重設為初始值。',
      outcome: 'warning',
    });
  };

  const handleRefreshHubSync = useCallback(async () => {
    if (!hubUser) {
      return { ok: false, message: '尚未登入 Account Hub，無法同步。' };
    }
    return hydrateFromHub(hubUser, true);
  }, [hubUser, hydrateFromHub]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] flex flex-col items-center justify-center gap-3 px-4 text-[#5B6660]">
        <BrandMark className="w-12 h-12 shadow-sm" />
        <div className="inline-flex items-center gap-2 text-sm font-medium text-[#1F2421]">
          <Loader2 className="w-4 h-4 animate-spin text-[#1F5F52]" aria-hidden="true" />
          <span>正在驗證 Account Hub 單一登入與校務權限...</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <LoginGateView
          accounts={accounts}
          sdkConfig={sdkConfig}
          onSignIn={handleSignIn}
          externalError={hubAuthError}
        />
        <OfflineIndicator />
      </>
    );
  }

  const userInitial = (currentUser.name || currentUser.email || 'U').trim().charAt(0).toUpperCase();
  const userBadgeText = currentUser.isSuperAdmin
    ? '校級超管'
    : isAdmin
      ? '管理員'
      : currentUser.department || ROLE_LABELS[currentUser.role];
  const userBadgeClass = currentUser.isSuperAdmin
    ? 'bg-[#F3EEFD] text-[#6D28D9]'
    : isAdmin
      ? 'bg-[#E9F2EF] text-[#174B3E]'
      : 'bg-[#EFECE4] text-[#5B6660]';

  const renderTopbarRight = () => (
    <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        aria-label="開啟快速啟動"
        className="inline-flex h-9 items-center gap-2 px-3 text-xs font-medium text-[#4A5550] bg-[#FAF8F4] hover:bg-[#EFECE4] border border-[#E5E1D8] rounded-xl transition-colors whitespace-nowrap shrink-0"
      >
        <Search className="w-3.5 h-3.5 text-[#74807A]" aria-hidden="true" />
        <span className="hidden sm:inline">快速啟動</span>
        <kbd className="hidden md:inline font-mono text-[11px] text-[#8E9893] bg-white px-1.5 py-0.5 rounded border border-[#E5E1D8]">
          ⌘K
        </kbd>
      </button>

      <div
        title={`${currentUser.name}（${currentUser.email}）`}
        className="flex items-center gap-2 py-1 pl-1.5 pr-2.5 rounded-full bg-[#FAF8F4] border border-[#E8E4DA] max-w-[220px] sm:max-w-none"
      >
        <span className="w-7 h-7 rounded-full bg-[#1F5F52] text-white text-xs font-bold inline-flex items-center justify-center shrink-0 overflow-hidden">
          {currentUser.photoURL ? (
            <img
              src={currentUser.photoURL}
              alt={currentUser.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            userInitial
          )}
        </span>
        <span className="hidden sm:inline text-xs font-semibold text-[#1F2421] truncate max-w-[110px]">
          {currentUser.name}
        </span>
        <span
          className={`hidden md:inline-flex items-center px-2 py-0.5 text-[11px] font-semibold rounded-full whitespace-nowrap ${userBadgeClass}`}
        >
          {userBadgeText}
        </span>
      </div>

      <button
        type="button"
        onClick={handleSignOut}
        className="inline-flex h-9 items-center gap-1.5 px-3 sm:px-3.5 text-xs font-semibold text-[#1F2421] bg-white hover:bg-[#FAF8F4] border border-[#E5E1D8] rounded-xl transition-colors whitespace-nowrap shrink-0"
      >
        <LogOut className="w-3.5 h-3.5 text-[#5B6660] sm:hidden" aria-hidden="true" />
        <span>登出</span>
      </button>
    </div>
  );

  // Standard User Shell: Minimal distraction-free App Launcher with consistent Topbar
  if (!isAdmin) {
    const effectiveSection: 'launcher' | 'manual' | 'changelog' =
      activeSection === 'manual'
        ? 'manual'
        : activeSection === 'changelog'
          ? 'changelog'
          : 'launcher';
    return (
      <div className="min-h-screen bg-[#F5F3EE] text-[#1F2421] flex flex-col">
        <header className="sticky top-0 z-30 h-[60px] bg-white border-b border-[#E5E1D8]">
          <div className="h-full max-w-[1200px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => safeSelectSection('launcher')}
              className="flex items-center gap-2.5 text-base font-bold tracking-tight text-[#1F2421] whitespace-nowrap shrink-0"
            >
              <BrandMark className="w-9 h-9 shrink-0 shadow-xs" />
              <span>LTPS 系統入口</span>
            </button>

            <nav
              aria-label="使用者導覽"
              className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-[#FAF8F4] border border-[#E8E4DA]"
            >
              <button
                type="button"
                onClick={() => safeSelectSection('launcher')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  effectiveSection === 'launcher'
                    ? 'bg-white text-[#174B3E] shadow-xs'
                    : 'text-[#5B6660] hover:text-[#1F2421]'
                }`}
              >
                應用啟動器
              </button>
              <button
                type="button"
                onClick={() => safeSelectSection('manual')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  effectiveSection === 'manual'
                    ? 'bg-white text-[#174B3E] shadow-xs'
                    : 'text-[#5B6660] hover:text-[#1F2421]'
                }`}
              >
                操作手冊
              </button>
              <button
                type="button"
                onClick={() => safeSelectSection('changelog')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  effectiveSection === 'changelog'
                    ? 'bg-white text-[#174B3E] shadow-xs'
                    : 'text-[#5B6660] hover:text-[#1F2421]'
                }`}
              >
                版本日誌
              </button>
            </nav>

            {renderTopbarRight()}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:py-8 space-y-5">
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
              <div className="flex justify-center sm:justify-start">
                <PWAInstallButton
                  variant="inline"
                  onInstalled={() => setToastMessage('已安裝 LTPS 系統入口應用程式')}
                />
              </div>
            </>
          ) : effectiveSection === 'manual' ? (
            <ManualView
              articles={manualArticles}
              isAdmin={false}
              onAddArticle={() => undefined}
              onDeleteArticle={() => undefined}
              onNotify={setToastMessage}
            />
          ) : (
            <ChangelogView />
          )}
        </main>

        <MobileBottomNav
          activeSection={effectiveSection}
          isAdmin={false}
          onSelectSection={safeSelectSection}
          onOpenDrawer={() => undefined}
          onSignOut={handleSignOut}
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
            className="fixed bottom-20 lg:bottom-5 right-4 z-50 px-4 py-2.5 text-xs font-medium text-white bg-[#1F2421] rounded-xl shadow-lg"
          >
            {toastMessage}
          </div>
        )}
      </div>
    );
  }

  // Administrator Shell: Full-width Topbar + Clean Left Sidebar + Main Content (aligned with ltps-account-hub)
  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#1F2421] flex flex-col">
      <header className="sticky top-0 z-30 h-[60px] bg-white border-b border-[#E5E1D8] px-4 sm:px-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="開啟導覽選單"
            className="lg:hidden min-h-[38px] min-w-[38px] -ml-1 flex items-center justify-center text-[#4A5550] bg-[#FAF8F4] border border-[#E5E1D8] hover:text-[#1F2421] rounded-xl"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => safeSelectSection('launcher')}
            className="flex items-center gap-2.5 text-base font-bold tracking-tight text-[#1F2421] whitespace-nowrap shrink-0"
          >
            <BrandMark className="w-9 h-9 shrink-0 shadow-xs" />
            <span>LTPS 系統入口</span>
          </button>

          <span className="hidden md:inline text-[#D8D2C5]" aria-hidden="true">
            /
          </span>
          <span className="hidden md:inline text-sm font-medium text-[#5B6660] truncate">
            {SECTION_TITLES[activeSection]}
          </span>
        </div>

        {renderTopbarRight()}
      </header>

      <div className="flex-1 flex min-w-0">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={safeSelectSection}
          currentUser={currentUser}
          accounts={accounts}
          onSwitchAccount={handleSwitchAccount}
          appCount={authorizedApps.length}
          activeNoticeCount={activeNoticeCount}
          auditCount={auditLogs.length}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          onPwaInstalled={() => setToastMessage('已安裝 LTPS 系統入口應用程式')}
          isSsoLive={isHubFirebaseConfigured}
          portalCloudSynced={portalCloudStatus.connected}
        />

        <main className="flex-1 min-w-0 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:py-7">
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
                if (portalCloudStatus.connected) {
                  void savePortalManualToCloud(article).catch(() => {});
                }
                appendAuditLog({
                  category: 'announcement',
                  action: '新增操作手冊條目',
                  target: article.chapter,
                  detail: `新增手冊條目「${article.title}」。`,
                });
              }}
              onDeleteArticle={(id) => {
                setManualArticles((prev) => prev.filter((item) => item.id !== id));
                if (portalCloudStatus.connected) {
                  void deletePortalManualFromCloud(id).catch(() => {});
                }
              }}
              onNotify={setToastMessage}
            />
          )}

          {activeSection === 'changelog' && <ChangelogView />}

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
                if (portalCloudStatus.connected) {
                  void savePortalAnnouncementToCloud(notice).catch(() => {});
                }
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
                  if (portalCloudStatus.connected) {
                    void savePortalAnnouncementToCloud({
                      ...target,
                      active: !target.active,
                    }).catch(() => {});
                  }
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
                if (portalCloudStatus.connected) {
                  void deletePortalAnnouncementFromCloud(id).catch(() => {});
                }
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
              onRefreshHubSync={handleRefreshHubSync}
              portalCloudStatus={portalCloudStatus}
            />
          )}
        </main>
      </div>

      <MobileBottomNav
        activeSection={activeSection}
        isAdmin
        onSelectSection={safeSelectSection}
        onOpenDrawer={() => setMobileNavOpen(true)}
        onSignOut={handleSignOut}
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
