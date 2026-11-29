import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithCustomToken,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth';
import { LtpsSdkConfig, PortalUserAccount, UserRole } from '../types/portal';

const SSO_STATE_KEY = 'ltps_sso_nonce_v1';
const VALID_ROLES: UserRole[] = ['admin', 'staff', 'finance', 'security'];

export interface AccountHubRuntimeConfig {
  hubUrl: string;
  appId: string;
  ssoLoginPath: string;
  ssoVerifyEndpoint: string;
  registryEndpoint: string;
  firebaseConfig: {
    apiKey: string;
    authDomain: string;
    projectId: string;
    appId: string;
  };
  isFirebaseConfigured: boolean;
  isLocalPreviewEnabled: boolean;
}

export interface VerifiedSsoSession {
  user: PortalUserAccount;
  idToken: string | null;
  source: 'firebase-sso' | 'hub-session' | 'local-preview';
}

export function getRuntimeAuthConfig(sdkConfig?: LtpsSdkConfig): AccountHubRuntimeConfig {
  const env = import.meta.env;
  const hubUrl = (
    sdkConfig?.hubUrl ||
    env.VITE_LTPS_HUB_URL ||
    'https://ltps-account-hub.mihsia.workers.dev'
  )
    .trim()
    .replace(/\/+$/, '');

  const appId = (sdkConfig?.portalAppId || env.VITE_LTPS_APP_ID || 'ltps-portal').trim();
  const ssoLoginPath = (env.VITE_LTPS_SSO_LOGIN_PATH || '/').trim();
  const ssoVerifyEndpoint = (env.VITE_LTPS_SSO_VERIFY_ENDPOINT || '/api/sso/exchange').trim();
  const registryEndpoint = (
    sdkConfig?.registryEndpoint ||
    env.VITE_LTPS_REGISTRY_ENDPOINT ||
    '/api/portal/apps'
  ).trim();

  const apiKey = (env.VITE_FIREBASE_API_KEY || '').trim();
  const authDomain = (env.VITE_FIREBASE_AUTH_DOMAIN || '').trim();
  const projectId = (env.VITE_FIREBASE_PROJECT_ID || '').trim();
  const firebaseAppId = (env.VITE_FIREBASE_APP_ID || '').trim();

  const isFirebaseConfigured = Boolean(apiKey && projectId);
  const isLocalPreviewEnabled = env.VITE_ENABLE_LOCAL_PREVIEW === 'true';

  return {
    hubUrl,
    appId,
    ssoLoginPath: ssoLoginPath.startsWith('/') ? ssoLoginPath : `/${ssoLoginPath}`,
    ssoVerifyEndpoint: ssoVerifyEndpoint.startsWith('/')
      ? ssoVerifyEndpoint
      : `/${ssoVerifyEndpoint}`,
    registryEndpoint: registryEndpoint.startsWith('/')
      ? registryEndpoint
      : `/${registryEndpoint}`,
    firebaseConfig: {
      apiKey,
      authDomain: authDomain || (projectId ? `${projectId}.firebaseapp.com` : ''),
      projectId,
      appId: firebaseAppId,
    },
    isFirebaseConfigured,
    isLocalPreviewEnabled,
  };
}

let cachedAuth: Auth | null = null;

export function getFirebaseAuthInstance(config: AccountHubRuntimeConfig): Auth | null {
  if (!config.isFirebaseConfigured) return null;
  if (cachedAuth) return cachedAuth;

  try {
    const existing: FirebaseApp | undefined = getApps()[0];
    const app = existing ?? initializeApp(config.firebaseConfig);
    cachedAuth = getAuth(app);
    return cachedAuth;
  } catch {
    return null;
  }
}

function isAllowedHubOrigin(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    if (parsed.protocol === 'https:') return true;
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

function generateNonce(): string {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Builds a validated Account Hub SSO redirect URL with CSRF state nonce.
 * Always restricts return URL to the current application origin.
 */
export function buildAccountHubLoginUrl(config: AccountHubRuntimeConfig): string | null {
  if (!isAllowedHubOrigin(config.hubUrl)) return null;

  const nonce = generateNonce();
  try {
    window.sessionStorage.setItem(SSO_STATE_KEY, nonce);
  } catch {
    // Ignore storage restriction
  }

  const returnUrl = `${window.location.origin}/`;
  const target = new URL(config.ssoLoginPath, config.hubUrl);
  target.searchParams.set('appId', config.appId);
  target.searchParams.set('redirect', returnUrl);
  target.searchParams.set('redirect_uri', returnUrl);
  target.searchParams.set('state', nonce);
  return target.toString();
}

export interface SsoCallbackPayload {
  customToken: string | null;
  ticket: string | null;
  stateValid: boolean;
  error: string | null;
}

/**
 * Reads SSO callback parameters from URL query or hash and immediately removes
 * sensitive tokens from browser history via history.replaceState.
 */
export function consumeSsoCallbackFromUrl(): SsoCallbackPayload | null {
  const url = new URL(window.location.href);
  const queryParams = url.searchParams;
  const hashRaw = url.hash.startsWith('#') ? url.hash.slice(1) : '';
  const hashParams = new URLSearchParams(hashRaw.includes('=') ? hashRaw : '');

  const customToken =
    queryParams.get('customToken') ||
    queryParams.get('firebaseToken') ||
    queryParams.get('token') ||
    hashParams.get('customToken') ||
    hashParams.get('firebaseToken') ||
    hashParams.get('token');

  const ticket =
    queryParams.get('ticket') ||
    queryParams.get('code') ||
    hashParams.get('ticket') ||
    hashParams.get('code');

  const returnedState = queryParams.get('state') || hashParams.get('state');
  const error = queryParams.get('error') || hashParams.get('error');

  if (!customToken && !ticket && !error) {
    return null;
  }

  let stateValid = true;
  try {
    const expectedNonce = window.sessionStorage.getItem(SSO_STATE_KEY);
    if (expectedNonce) {
      window.sessionStorage.removeItem(SSO_STATE_KEY);
      if (returnedState && returnedState !== expectedNonce) {
        stateValid = false;
      }
    }
  } catch {
    // Ignore sessionStorage errors
  }

  // Strip sensitive callback parameters from URL immediately
  const sensitiveKeys = [
    'customToken',
    'firebaseToken',
    'token',
    'ticket',
    'code',
    'state',
    'error',
  ];
  sensitiveKeys.forEach((key) => queryParams.delete(key));
  const cleanSearch = queryParams.toString();
  const cleanUrl = `${url.pathname}${cleanSearch ? `?${cleanSearch}` : ''}`;
  window.history.replaceState({}, document.title, cleanUrl);

  return {
    customToken,
    ticket,
    stateValid,
    error,
  };
}

function normalizeRole(rawRole: unknown, isAdminFlag?: unknown): UserRole {
  if (isAdminFlag === true) return 'admin';
  if (typeof rawRole === 'string' && VALID_ROLES.includes(rawRole as UserRole)) {
    return rawRole as UserRole;
  }
  if (Array.isArray(rawRole)) {
    if (rawRole.includes('admin')) return 'admin';
    const matched = rawRole.find((r) => typeof r === 'string' && VALID_ROLES.includes(r as UserRole));
    if (matched) return matched as UserRole;
  }
  return 'staff';
}

function formatNow(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(
    d.getMinutes()
  ).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
}

export async function firebaseUserToSession(
  fbUser: User,
  managedAccounts: PortalUserAccount[]
): Promise<VerifiedSsoSession> {
  const tokenResult = await fbUser.getIdTokenResult();
  const claims = tokenResult.claims;

  const matchedManaged = managedAccounts.find(
    (a) =>
      a.uid === fbUser.uid ||
      (fbUser.email && a.email.toLowerCase() === fbUser.email.toLowerCase())
  );

  const claimRole = normalizeRole(claims.role ?? claims.roles, claims.admin ?? claims.isAdmin);
  const role: UserRole =
    claims.role || claims.roles || claims.admin !== undefined || claims.isAdmin !== undefined
      ? claimRole
      : (matchedManaged?.role ?? 'staff');

  const claimAllowedApps = Array.isArray(claims.allowedApps)
    ? claims.allowedApps.filter((x): x is string => typeof x === 'string')
    : [];

  const user: PortalUserAccount = {
    uid: fbUser.uid,
    name: fbUser.displayName || matchedManaged?.name || fbUser.email?.split('@')[0] || 'LTPS 使用者',
    email: fbUser.email || matchedManaged?.email || `${fbUser.uid}@ltps.edu.tw`,
    department:
      (typeof claims.department === 'string' && claims.department) ||
      matchedManaged?.department ||
      '校務單位',
    role,
    status: matchedManaged?.status === 'suspended' ? 'suspended' : 'active',
    extraAppIds: Array.from(
      new Set([...(matchedManaged?.extraAppIds ?? []), ...claimAllowedApps])
    ),
    lastLoginAt: formatNow(),
    createdAt: matchedManaged?.createdAt ?? new Date().toISOString().slice(0, 10),
  };

  return {
    user,
    idToken: tokenResult.token,
    source: 'firebase-sso',
  };
}

/**
 * Exchanges an Account Hub SSO ticket for a Firebase Custom Token via Account Hub API.
 */
async function exchangeTicketForCustomToken(
  config: AccountHubRuntimeConfig,
  ticket: string
): Promise<{ customToken?: string; user?: Partial<PortalUserAccount>; error?: string }> {
  if (!isAllowedHubOrigin(config.hubUrl)) {
    return { error: 'Account Hub 網址不受信任。' };
  }

  try {
    const endpoint = new URL(config.ssoVerifyEndpoint, config.hubUrl).toString();
    const res = await fetch(endpoint, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-LTPS-App-Id': config.appId,
      },
      body: JSON.stringify({
        ticket,
        appId: config.appId,
      }),
    });

    if (!res.ok) {
      return { error: `Account Hub 憑證交換失敗（HTTP ${res.status}）。` };
    }

    const data = (await res.json()) as Record<string, unknown>;
    const customToken =
      typeof data.customToken === 'string'
        ? data.customToken
        : typeof data.firebaseToken === 'string'
          ? data.firebaseToken
          : undefined;

    return { customToken };
  } catch {
    return { error: '無法連線至 Account Hub 交換登入憑證，請確認 CORS 與端點設定。' };
  }
}

/**
 * Processes an incoming Account Hub SSO callback and signs into Firebase Auth.
 */
export async function completeAccountHubSsoCallback(
  config: AccountHubRuntimeConfig,
  callback: SsoCallbackPayload
): Promise<{ ok: boolean; error?: string }> {
  if (callback.error) {
    return { ok: false, error: `Account Hub 驗證未通過：${callback.error}` };
  }

  if (!callback.stateValid) {
    return { ok: false, error: '登入請求狀態碼驗證失敗，請重新發起單一登入。' };
  }

  const auth = getFirebaseAuthInstance(config);
  if (!auth) {
    return {
      ok: false,
      error:
        '已收到 Account Hub 回傳憑證，但本系統尚未設定目標 Firebase 專案環境變數（VITE_FIREBASE_API_KEY / VITE_FIREBASE_PROJECT_ID）。',
    };
  }

  let tokenToSignIn = callback.customToken;

  if (!tokenToSignIn && callback.ticket) {
    const exchanged = await exchangeTicketForCustomToken(config, callback.ticket);
    if (exchanged.error || !exchanged.customToken) {
      return { ok: false, error: exchanged.error ?? '未取得有效 Firebase Custom Token。' };
    }
    tokenToSignIn = exchanged.customToken;
  }

  if (!tokenToSignIn) {
    return { ok: false, error: 'Account Hub 回傳參數缺少登入憑證。' };
  }

  try {
    await signInWithCustomToken(auth, tokenToSignIn);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error:
        'Firebase Custom Token 驗證失敗，請確認 Account Hub 註冊的目標 Firebase 專案 ID 與本系統設定一致。',
    };
  }
}

export function subscribeFirebaseSsoAuth(
  config: AccountHubRuntimeConfig,
  managedAccounts: PortalUserAccount[],
  onSessionChange: (session: VerifiedSsoSession | null) => void
): () => void {
  const auth = getFirebaseAuthInstance(config);
  if (!auth) {
    onSessionChange(null);
    return () => undefined;
  }

  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      onSessionChange(null);
      return;
    }
    try {
      const session = await firebaseUserToSession(fbUser, managedAccounts);
      onSessionChange(session);
    } catch {
      onSessionChange(null);
    }
  });
}

export async function signOutAccountHub(config: AccountHubRuntimeConfig): Promise<void> {
  const auth = getFirebaseAuthInstance(config);
  if (auth) {
    try {
      await firebaseSignOut(auth);
    } catch {
      // Ignore signOut errors
    }
  }
}
