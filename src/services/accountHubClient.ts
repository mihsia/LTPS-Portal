import {
  GoogleAuthProvider,
  linkWithCredential,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type AuthCredential,
  type UserCredential,
} from 'firebase/auth';
import { httpsCallable } from 'firebase/functions';
import { hubAuth, hubFunctions, portalAuth } from '../lib/firebase';
import { AppIconKey, PortalApp, PortalUserAccount, UserRole } from '../types/portal';

export type HubAccountStatus = 'active' | 'disabled';

export interface HubAppRoleDefinition {
  key: string;
  label: string;
  shortCode: string;
  isAdmin: boolean;
  supportsModules?: boolean;
}

export interface HubAppDefinition {
  id: string;
  name: string;
  shortName?: string;
  description?: string;
  url?: string;
  targetProjectId?: string;
  roles?: HubAppRoleDefinition[];
  updatedAt?: string;
}

export interface HubAppAccessRecord {
  status: HubAccountStatus;
  role: string;
  modules?: string[];
  updatedAt?: string;
}

export interface HubAccountRecord {
  uid: string;
  email: string;
  name: string;
  dept: string;
  jobTitle?: string;
  globalStatus: HubAccountStatus;
  isSuperAdmin: boolean;
  claimsVersion: number;
  apps: Record<string, HubAppAccessRecord>;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface HubMyAccessResponse {
  exists: boolean;
  claimsSynced?: boolean;
  account: HubAccountRecord | null;
  appConfig: HubAppDefinition | null;
  apps?: HubAppDefinition[];
}

export interface HubIssueAppTokenResponse {
  customToken: string;
  targetProjectId: string;
  uid: string;
  claims: Record<string, unknown>;
  appConfig: HubAppDefinition;
  account: HubAccountRecord;
}

export interface HubListAccountsResponse {
  mode: 'hub';
  canManage: boolean;
  apps: HubAppDefinition[];
  accounts: HubAccountRecord[];
}

export class HubGoogleLinkRequiredError extends Error {
  readonly credential: AuthCredential;
  readonly email: string;

  constructor(credential: AuthCredential, email: string) {
    super('這個 Google 帳號已對應既有的密碼帳號，請輸入原密碼以完成連結。');
    this.name = 'HubGoogleLinkRequiredError';
    this.credential = credential;
    this.email = email;
  }
}

export function mapFirebaseAuthError(
  code?: string,
  stage: 'sign-in' | 'link' = 'sign-in',
): string | null {
  if (!code) return '登入失敗，請稍後再試。';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return null;
  }
  if (code === 'auth/popup-blocked') {
    return '瀏覽器阻擋了 Google 登入視窗，請允許彈出視窗後再試。';
  }
  if (code === 'auth/unauthorized-domain') {
    return '目前網域尚未加入 Account Hub Firebase Authentication 的 Authorized domains 白名單。';
  }
  if (code === 'auth/user-disabled') {
    return '此帳號已停用，請聯絡系統管理員。';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found'
  ) {
    return stage === 'link'
      ? '原密碼不正確，請重新輸入以完成連結。'
      : '帳號或密碼不正確。';
  }
  if (code === 'auth/too-many-requests') {
    return '嘗試次數過多，請稍後再試。';
  }
  if (code === 'auth/network-request-failed') {
    return '網路連線異常，請確認網路狀態後再試。';
  }
  if (
    code === 'auth/blocking-function-error-response' ||
    code === 'auth/internal-error'
  ) {
    return '此帳號尚未於帳號中心建立或已全校停用，請聯絡系統管理員。';
  }
  return `登入失敗（${code}）`;
}

export async function signInWithHubGoogle(): Promise<UserCredential | null> {
  if (!hubAuth) {
    throw new Error('尚未設定 Account Hub Firebase 環境變數（VITE_HUB_FIREBASE_*）。');
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    return await signInWithPopup(hubAuth, provider);
  } catch (err: unknown) {
    const e = err as { code?: string; customData?: { email?: string } };
    if (
      e?.code === 'auth/popup-closed-by-user' ||
      e?.code === 'auth/cancelled-popup-request'
    ) {
      return null;
    }
    if (e?.code === 'auth/account-exists-with-different-credential') {
      const credential = GoogleAuthProvider.credentialFromError(err as never);
      const email = e.customData?.email || '';
      if (credential && email) {
        throw new HubGoogleLinkRequiredError(credential, email);
      }
    }
    throw err;
  }
}

export async function signInWithHubPassword(
  email: string,
  password: string,
  pendingCredential: AuthCredential | null = null,
): Promise<UserCredential> {
  if (!hubAuth) {
    throw new Error('尚未設定 Account Hub Firebase 環境變數（VITE_HUB_FIREBASE_*）。');
  }
  const result = await signInWithEmailAndPassword(hubAuth, email.trim(), password);
  if (pendingCredential) {
    try {
      await linkWithCredential(result.user, pendingCredential);
    } catch (err) {
      await signOut(hubAuth).catch(() => {});
      throw err;
    }
  }
  return result;
}

export async function signOutAllFirebase(): Promise<void> {
  const tasks: Promise<unknown>[] = [];
  if (hubAuth?.currentUser) tasks.push(signOut(hubAuth));
  if (portalAuth && portalAuth !== hubAuth && portalAuth.currentUser) {
    tasks.push(signOut(portalAuth));
  }
  await Promise.allSettled(tasks);
}

export async function callGetMyAccess(
  appId: string | null = null,
): Promise<HubMyAccessResponse> {
  if (!hubFunctions) {
    throw new Error('Account Hub Functions 尚未初始化。');
  }
  const fn = httpsCallable<{ appId: string | null }, HubMyAccessResponse>(
    hubFunctions,
    'accounts_getMyAccess',
  );
  const res = await fn({ appId });
  return res.data;
}

export async function callIssueAppToken(
  appId: string,
): Promise<HubIssueAppTokenResponse> {
  if (!hubFunctions) {
    throw new Error('Account Hub Functions 尚未初始化。');
  }
  const fn = httpsCallable<{ appId: string }, HubIssueAppTokenResponse>(
    hubFunctions,
    'accounts_issueAppToken',
  );
  const res = await fn({ appId });
  return res.data;
}

export async function callListHubApps(): Promise<HubAppDefinition[]> {
  if (!hubFunctions) {
    throw new Error('Account Hub Functions 尚未初始化。');
  }
  const fn = httpsCallable<Record<string, never>, { apps: HubAppDefinition[] }>(
    hubFunctions,
    'accounts_listApps',
  );
  const res = await fn({});
  return res.data.apps ?? [];
}

export async function callListHubAccounts(): Promise<HubListAccountsResponse> {
  if (!hubFunctions) {
    throw new Error('Account Hub Functions 尚未初始化。');
  }
  const fn = httpsCallable<{ mode: 'hub' }, HubListAccountsResponse>(
    hubFunctions,
    'accounts_list',
  );
  const res = await fn({ mode: 'hub' });
  return res.data;
}

export interface PortalBrokerResult {
  ok: boolean;
  uid?: string;
  targetProjectId?: string;
  errorMessage?: string;
}

/**
 * 透過 Account Hub Token Broker 換發 ltps-portal 專案的 Custom Token 並完成登入。
 * 若尚未在 Account Hub 設定 APP_SERVICE_ACCOUNTS 或 portal 系統，回傳失敗訊息但不阻斷入口登入。
 */
export async function exchangePortalCustomToken(
  portalAppId: string,
): Promise<PortalBrokerResult> {
  if (!portalAuth) {
    return {
      ok: false,
      errorMessage: '尚未設定 ltps-portal Firebase 環境變數（VITE_FIREBASE_*）。',
    };
  }
  if (portalAuth === hubAuth) {
    return {
      ok: true,
      uid: portalAuth.currentUser?.uid,
      targetProjectId: portalAuth.app.options.projectId,
    };
  }
  try {
    const broker = await callIssueAppToken(portalAppId);
    await signInWithCustomToken(portalAuth, broker.customToken);
    return {
      ok: true,
      uid: broker.uid,
      targetProjectId: broker.targetProjectId,
    };
  } catch (err: unknown) {
    const e = err as { message?: string; code?: string };
    return {
      ok: false,
      errorMessage:
        e?.message ||
        '無法向 Account Hub 換發 ltps-portal 跨專案憑證，請確認已完成 APP_SERVICE_ACCOUNTS 設定。',
    };
  }
}

export function isPortalAdminAccount(
  account: HubAccountRecord | null,
  portalAppId: string,
): boolean {
  if (!account || account.globalStatus !== 'active') return false;
  if (account.isSuperAdmin) return true;
  const portalAccess = account.apps?.[portalAppId];
  return portalAccess?.status === 'active' && portalAccess?.role === 'admin';
}

export function canUserAccessHubApp(
  account: HubAccountRecord | null,
  appId: string,
  portalAppId: string,
): boolean {
  if (!account || account.globalStatus !== 'active') return false;
  if (account.isSuperAdmin) return true;
  if (appId === 'ltps-account-hub') {
    return isPortalAdminAccount(account, portalAppId);
  }
  if (account.apps?.[appId]?.status === 'active') return true;
  // 與 ltps-account-hub tokenBroker.cjs 保持一致：財務管理者同時具備校長儀表板權限
  if (
    appId === 'board' &&
    account.apps?.finance?.status === 'active' &&
    account.apps?.finance?.role === 'admin'
  ) {
    return true;
  }
  return false;
}

export function mapHubAccountToPortalUser(
  account: HubAccountRecord,
  portalAppId: string,
  photoURL?: string | null,
): PortalUserAccount {
  const isAdmin = isPortalAdminAccount(account, portalAppId);
  let role: UserRole = 'staff';
  if (isAdmin) {
    role = 'admin';
  } else if (account.apps?.finance?.status === 'active') {
    role = 'finance';
  } else if (account.apps?.patrol?.status === 'active') {
    role = 'security';
  }

  const extraAppIds = Object.entries(account.apps ?? {})
    .filter(([, access]) => access?.status === 'active')
    .map(([appId]) => appId);

  if (
    account.apps?.finance?.status === 'active' &&
    account.apps?.finance?.role === 'admin' &&
    !extraAppIds.includes('board')
  ) {
    extraAppIds.push('board');
  }

  return {
    uid: account.uid,
    name: account.name || account.email.split('@')[0],
    email: account.email,
    department: account.dept || '教職員',
    role,
    status: account.globalStatus === 'active' ? 'active' : 'suspended',
    extraAppIds,
    lastLoginAt: account.updatedAt ? account.updatedAt.slice(0, 16).replace('T', ' ') : null,
    createdAt: account.createdAt ? account.createdAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
    photoURL: photoURL ?? null,
    isSuperAdmin: Boolean(account.isSuperAdmin),
  };
}

const KNOWN_APP_DEFAULTS: Record<
  string,
  {
    shortName: string;
    category: string;
    icon: AppIconKey;
    colorTheme: PortalApp['colorTheme'];
    order: number;
    allowedRoles: UserRole[];
  }
> = {
  'ltps-account-hub': {
    shortName: '帳號管理中心',
    category: '系統與權限',
    icon: 'shield',
    colorTheme: 'forest',
    order: 1,
    allowedRoles: ['admin'],
  },
  patrol: {
    shortName: '校園教學巡堂',
    category: '校園安全',
    icon: 'clipboard',
    colorTheme: 'teal',
    order: 2,
    allowedRoles: ['admin', 'staff', 'security'],
  },
  finance: {
    shortName: '基金預算系統',
    category: '財務總務',
    icon: 'wallet',
    colorTheme: 'amber',
    order: 3,
    allowedRoles: ['admin', 'finance'],
  },
  board: {
    shortName: '校長儀表板',
    category: '校務決策',
    icon: 'bar-chart',
    colorTheme: 'cobalt',
    order: 4,
    allowedRoles: ['admin', 'finance'],
  },
};

function inferPlatform(url: string): PortalApp['platform'] {
  if (url.includes('.workers.dev') || url.includes('.pages.dev')) {
    return 'Cloudflare Workers';
  }
  if (url.includes('.web.app') || url.includes('.firebaseapp.com')) {
    return 'Firebase Hosting';
  }
  if (url.includes('.run.app')) {
    return 'Cloud Run';
  }
  return '其他平台';
}

/**
 * 將 Account Hub 的 /apps 系統清單與 ltps-portal Firestore 的顯示設定合併成統一的 PortalApp 清單。
 */
export function mergeHubAppsWithPortalMeta(
  hubApps: HubAppDefinition[],
  portalMetaApps: PortalApp[],
  hubUrl: string,
  portalAppId: string,
): PortalApp[] {
  const metaMap = new Map<string, PortalApp>();
  for (const meta of portalMetaApps) {
    metaMap.set(meta.appId, meta);
  }

  const merged: PortalApp[] = [];
  const seenIds = new Set<string>();

  // 1. 帳號與權限中心（管理員入口）
  const hubMeta = metaMap.get('ltps-account-hub');
  merged.push({
    appId: 'ltps-account-hub',
    name: hubMeta?.name || '利澤國小校級帳號管理中心',
    shortName: hubMeta?.shortName || '帳號管理中心',
    description:
      hubMeta?.description ||
      '管理全校教職員帳號、Google 單一登入、系統註冊表與雙層管理員權限。',
    url: hubMeta?.url || hubUrl,
    category: hubMeta?.category || '系統與權限',
    platform: hubMeta?.platform || inferPlatform(hubUrl),
    firebaseProjectId: hubMeta?.firebaseProjectId || 'ltps-account-hub',
    status: hubMeta?.status || 'active',
    allowedRoles: hubMeta?.allowedRoles || ['admin'],
    icon: hubMeta?.icon || 'shield',
    colorTheme: hubMeta?.colorTheme || 'forest',
    iconUrl: hubMeta?.iconUrl,
    order: hubMeta?.order ?? 1,
    updatedAt: hubMeta?.updatedAt || new Date().toISOString().slice(0, 10),
  });
  seenIds.add('ltps-account-hub');

  // 2. Account Hub 已註冊之所有子系統（排除入口自身）
  hubApps.forEach((hubApp, idx) => {
    if (!hubApp.id || hubApp.id === portalAppId || hubApp.id === 'ltps-portal') {
      return;
    }
    const existing = metaMap.get(hubApp.id);
    const defaults = KNOWN_APP_DEFAULTS[hubApp.id];
    const resolvedUrl = hubApp.url || existing?.url || '';
    if (!resolvedUrl) return;

    merged.push({
      appId: hubApp.id,
      name: existing?.name || hubApp.name || hubApp.shortName || hubApp.id,
      shortName: existing?.shortName || defaults?.shortName || hubApp.shortName,
      description:
        existing?.description || hubApp.description || `${hubApp.name} 校務應用系統`,
      url: resolvedUrl,
      category: existing?.category || defaults?.category || '校務應用',
      platform: existing?.platform || inferPlatform(resolvedUrl),
      firebaseProjectId:
        hubApp.targetProjectId || existing?.firebaseProjectId || hubApp.id,
      status: existing?.status || 'active',
      allowedRoles: existing?.allowedRoles || defaults?.allowedRoles || ['admin', 'staff'],
      icon: existing?.icon || defaults?.icon || 'layers',
      colorTheme: existing?.colorTheme || defaults?.colorTheme,
      iconUrl: existing?.iconUrl,
      order: existing?.order ?? defaults?.order ?? idx + 10,
      updatedAt:
        hubApp.updatedAt?.slice(0, 10) ||
        existing?.updatedAt ||
        new Date().toISOString().slice(0, 10),
    });
    seenIds.add(hubApp.id);
  });

  // 3. 保留僅在 Portal 額外建立的自訂連結系統
  for (const extra of portalMetaApps) {
    if (seenIds.has(extra.appId)) continue;
    // 略過舊示範 ID（避免與 Account Hub 的 patrol/finance 重複）
    if (
      (extra.appId === 'campus-patrol' && seenIds.has('patrol')) ||
      (extra.appId === 'ltps-finance-budget' && seenIds.has('finance'))
    ) {
      continue;
    }
    merged.push(extra);
    seenIds.add(extra.appId);
  }

  return merged.sort((a, b) => a.order - b.order);
}
