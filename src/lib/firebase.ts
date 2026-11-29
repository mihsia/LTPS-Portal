import { getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getFunctions, type Functions } from 'firebase/functions';

const PLACEHOLDER_APP_IDS = new Set([
  '1:123456789012:web:abcdef123456',
  'YOUR_APP_ID',
]);

function readEnv(key: string): string {
  const raw = import.meta.env[key];
  return typeof raw === 'string' ? raw.trim() : '';
}

function buildConfig(prefix: 'VITE_HUB_FIREBASE_' | 'VITE_FIREBASE_'): FirebaseOptions {
  const config: FirebaseOptions = {
    apiKey: readEnv(`${prefix}API_KEY`),
    authDomain: readEnv(`${prefix}AUTH_DOMAIN`),
    projectId: readEnv(`${prefix}PROJECT_ID`),
    storageBucket: readEnv(`${prefix}STORAGE_BUCKET`) || undefined,
    messagingSenderId: readEnv(`${prefix}MESSAGING_SENDER_ID`) || undefined,
    appId: readEnv(`${prefix}APP_ID`) || undefined,
  };
  return config;
}

function isValidFirebaseConfig(config: FirebaseOptions): boolean {
  return Boolean(config.apiKey && config.authDomain && config.projectId);
}

function getOrCreateApp(name: string, config: FirebaseOptions): FirebaseApp {
  const existing = getApps().find((app) => app.name === name);
  if (existing) return existing;
  return initializeApp(config, name);
}

export const HUB_FIREBASE_CONFIG = buildConfig('VITE_HUB_FIREBASE_');
export const PORTAL_FIREBASE_CONFIG = buildConfig('VITE_FIREBASE_');

export const DEFAULT_HUB_URL_FROM_ENV =
  readEnv('VITE_HUB_URL') || 'https://ltps-account-hub.mihsia.workers.dev';
export const DEFAULT_PORTAL_APP_ID_FROM_ENV =
  readEnv('VITE_PORTAL_APP_ID') || 'portal';

export const isHubFirebaseConfigured = isValidFirebaseConfig(HUB_FIREBASE_CONFIG);
export const isPortalFirebaseConfigured = isValidFirebaseConfig(PORTAL_FIREBASE_CONFIG);

export const hasPlaceholderPortalAppId = Boolean(
  PORTAL_FIREBASE_CONFIG.appId && PLACEHOLDER_APP_IDS.has(PORTAL_FIREBASE_CONFIG.appId),
);
export const hasPlaceholderHubAppId = Boolean(
  HUB_FIREBASE_CONFIG.appId && PLACEHOLDER_APP_IDS.has(HUB_FIREBASE_CONFIG.appId),
);

export const hubApp: FirebaseApp | null = isHubFirebaseConfigured
  ? getOrCreateApp('ltps-account-hub', HUB_FIREBASE_CONFIG)
  : null;

export const hubAuth: Auth | null = hubApp ? getAuth(hubApp) : null;
export const hubDb: Firestore | null = hubApp ? getFirestore(hubApp) : null;
export const hubFunctions: Functions | null = hubApp ? getFunctions(hubApp) : null;

const isSameProject =
  isHubFirebaseConfigured &&
  isPortalFirebaseConfigured &&
  HUB_FIREBASE_CONFIG.projectId === PORTAL_FIREBASE_CONFIG.projectId;

export const portalApp: FirebaseApp | null = isPortalFirebaseConfigured
  ? isSameProject && hubApp
    ? hubApp
    : getOrCreateApp('ltps-portal', PORTAL_FIREBASE_CONFIG)
  : null;

export const portalAuth: Auth | null = portalApp ? getAuth(portalApp) : null;
export const portalDb: Firestore | null = portalApp ? getFirestore(portalApp) : null;

export interface FirebaseEnvStatus {
  hubConfigured: boolean;
  hubProjectId: string;
  hubAppIdPlaceholder: boolean;
  portalConfigured: boolean;
  portalProjectId: string;
  portalAppIdPlaceholder: boolean;
  dualProjectMode: boolean;
}

export const FIREBASE_ENV_STATUS: FirebaseEnvStatus = {
  hubConfigured: isHubFirebaseConfigured,
  hubProjectId: HUB_FIREBASE_CONFIG.projectId || '',
  hubAppIdPlaceholder: hasPlaceholderHubAppId,
  portalConfigured: isPortalFirebaseConfigured,
  portalProjectId: PORTAL_FIREBASE_CONFIG.projectId || '',
  portalAppIdPlaceholder: hasPlaceholderPortalAppId,
  dualProjectMode: isHubFirebaseConfigured && isPortalFirebaseConfigured && !isSameProject,
};
