import { LtpsSdkConfig, PortalApp, UserRole } from '../types/portal';

const VALID_ROLES: UserRole[] = ['admin', 'staff', 'finance', 'security'];

/**
 * Validates that a URL uses an explicit http:// or https:// scheme.
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Normalizes a Hub base URL and endpoint path into a safe fetch URL.
 */
export function buildRegistryApiUrl(config: LtpsSdkConfig): string | null {
  if (!isSafeHttpUrl(config.hubUrl)) return null;
  const base = config.hubUrl.trim().replace(/\/+$/, '');
  const path = config.registryEndpoint.trim().startsWith('/')
    ? config.registryEndpoint.trim()
    : `/${config.registryEndpoint.trim()}`;
  return `${base}${path}`;
}

export interface RemoteSyncResult {
  ok: boolean;
  apps?: PortalApp[];
  message: string;
}

/**
 * Attempts to fetch the user's authorized app list from ltps-account-hub.
 * Expects either a JSON array of PortalApp objects or { apps: PortalApp[] }.
 */
export async function fetchRemoteRegistry(config: LtpsSdkConfig): Promise<RemoteSyncResult> {
  const endpoint = buildRegistryApiUrl(config);
  if (!endpoint) {
    return {
      ok: false,
      message: 'Account Hub 網址格式無效，請確認以 https:// 開頭。',
    };
  }

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'X-LTPS-App-Id': config.portalAppId,
      },
    });

    if (!response.ok) {
      return {
        ok: false,
        message: `遠端端點回傳狀態碼 ${response.status}。請確認 ${config.registryEndpoint} 已部署並開放目前網域的 CORS 與驗證權限。`,
      };
    }

    const payload = await response.json();
    const rawList: unknown[] = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.apps)
        ? payload.apps
        : [];

    if (rawList.length === 0) {
      return {
        ok: false,
        message: '遠端回傳資料為空，或格式不符合 { apps: PortalApp[] } 規範。',
      };
    }

    const parsedApps: PortalApp[] = [];
    for (let i = 0; i < rawList.length; i += 1) {
      const item = rawList[i] as Record<string, unknown>;
      const url = typeof item.url === 'string' ? item.url.trim() : '';
      const appId = typeof item.appId === 'string' ? item.appId.trim() : '';
      const name = typeof item.name === 'string' ? item.name.trim() : '';

      if (!appId || !name || !isSafeHttpUrl(url)) continue;

      const rawRoles = Array.isArray(item.allowedRoles) ? item.allowedRoles : ['admin'];
      const allowedRoles = rawRoles.filter((r): r is UserRole =>
        typeof r === 'string' && VALID_ROLES.includes(r as UserRole)
      );

      parsedApps.push({
        appId,
        name,
        description: typeof item.description === 'string' ? item.description : '',
        url,
        category: typeof item.category === 'string' ? item.category : '其他應用',
        platform:
          item.platform === 'Cloudflare Workers' ||
          item.platform === 'Firebase Hosting' ||
          item.platform === 'Cloud Run'
            ? item.platform
            : '其他平台',
        firebaseProjectId:
          typeof item.firebaseProjectId === 'string' ? item.firebaseProjectId : appId,
        status:
          item.status === 'maintenance' || item.status === 'beta' ? item.status : 'active',
        allowedRoles: allowedRoles.length > 0 ? allowedRoles : ['admin'],
        icon: 'layers',
        order: typeof item.order === 'number' ? item.order : i + 1,
        updatedAt:
          typeof item.updatedAt === 'string'
            ? item.updatedAt
            : new Date().toISOString().slice(0, 10),
      });
    }

    if (parsedApps.length === 0) {
      return {
        ok: false,
        message: '遠端回傳的資料中沒有符合格式的有效系統項目。',
      };
    }

    return {
      ok: true,
      apps: parsedApps,
      message: `已成功從 Account Hub 同步 ${parsedApps.length} 個系統。`,
    };
  } catch {
    return {
      ok: false,
      message:
        '無法連線至遠端 API（可能是尚未在 Account Hub 建立該端點，或尚未設定 CORS 白名單）。目前將維持本地註冊表運作。',
    };
  }
}

/**
 * Generates ready-to-paste @ltps/account-sdk bootstrap code for the Portal project.
 */
export function generateSdkSnippet(config: LtpsSdkConfig): string {
  return `// src/lib/ltpsSso.ts
import { initLtpsAccount } from '@ltps/account-sdk';
import { getAuth } from 'firebase/auth';
import { initializeApp } from 'firebase/app';

const firebaseApp = initializeApp({
  projectId: '${config.firebaseProjectId}',
  // ...填入此 Portal 的 Firebase Web Config
});

export const ltpsAccount = initLtpsAccount({
  appId: '${config.portalAppId}',
  hubUrl: '${config.hubUrl}',
  auth: getAuth(firebaseApp),
});

// 1. 確保使用者已完成跨專案單一登入
export async function ensurePortalSession() {
  const session = await ltpsAccount.requireLogin();
  return session; // { uid, email, displayName, roles, idToken }
}

// 2. 向 Account Hub 取得「目前使用者有權限進入」的系統清單
export async function loadAuthorizedApps(idToken: string) {
  const res = await fetch('${config.hubUrl.replace(/\/+$/, '')}${config.registryEndpoint}', {
    headers: {
      Authorization: \`Bearer \${idToken}\`,
      'X-LTPS-App-Id': '${config.portalAppId}',
    },
  });
  if (!res.ok) throw new Error('無法載入系統清單');
  return res.json();
}`;
}

/**
 * Generates the recommended JSON response schema for Account Hub's /api/portal/apps endpoint.
 */
export function generateHubApiSchema(apps: PortalApp[]): string {
  const sample = {
    version: 1,
    apps: apps.map((app) => ({
      appId: app.appId,
      name: app.name,
      description: app.description,
      url: app.url,
      category: app.category,
      platform: app.platform,
      firebaseProjectId: app.firebaseProjectId,
      status: app.status,
      allowedRoles: app.allowedRoles,
      order: app.order,
    })),
  };
  return JSON.stringify(sample, null, 2);
}

/**
 * Generates a lightweight App Switcher integration snippet for child apps
 * (campus-patrol, ltps-finance-budget, etc.).
 */
export function generateAppSwitcherSnippet(config: LtpsSdkConfig): string {
  return `// 在各子系統（campus-patrol、ltps-finance-budget 等）頂部列加入「返回入口 / 切換系統」
export const LTPS_PORTAL_URL = window.location.origin; // 上線後改為正式 Portal 網址
export const ACCOUNT_HUB_APPS_API = '${config.hubUrl.replace(/\/+$/, '')}${config.registryEndpoint}';

// 子系統可透過同一組 @ltps/account-sdk token 呼叫 ACCOUNT_HUB_APPS_API
// 在右上角呈現九宮格系統切換選單，免重登直接切換至其他授權系統。`;
}
