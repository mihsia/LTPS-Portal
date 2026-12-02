export type UserRole = 'admin' | 'staff' | 'finance' | 'security';

export type AccountStatus = 'active' | 'suspended';

export type AppStatus = 'active' | 'maintenance' | 'beta';

export type AppIconKey =
  | 'shield'
  | 'clipboard'
  | 'wallet'
  | 'building'
  | 'calendar'
  | 'file-text'
  | 'users'
  | 'layers'
  | 'wrench'
  | 'bar-chart';

export type AppColorTheme =
  | 'forest'
  | 'teal'
  | 'amber'
  | 'cobalt'
  | 'indigo'
  | 'emerald'
  | 'orange'
  | 'rose'
  | 'plum'
  | 'slate';

export type PortalNavSection =
  | 'launcher'
  | 'manual'
  | 'changelog'
  | 'dashboard'
  | 'registry'
  | 'accounts'
  | 'audit'
  | 'announcements'
  | 'integration';

export interface PortalApp {
  appId: string;
  name: string;
  shortName?: string;
  description: string;
  url: string;
  category: string;
  platform: 'Cloudflare Workers' | 'Firebase Hosting' | 'Cloud Run' | '其他平台';
  firebaseProjectId: string;
  status: AppStatus;
  allowedRoles: UserRole[];
  icon: AppIconKey;
  colorTheme?: AppColorTheme;
  iconUrl?: string;
  order: number;
  updatedAt: string;
}

export interface PortalUserAccount {
  uid: string;
  name: string;
  email: string;
  department: string;
  role: UserRole;
  status: AccountStatus;
  extraAppIds: string[];
  lastLoginAt: string | null;
  createdAt: string;
  photoURL?: string | null;
  isSuperAdmin?: boolean;
}

export type AuditLogCategory = 'auth' | 'app' | 'account' | 'announcement' | 'sso';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  category: AuditLogCategory;
  action: string;
  actorName: string;
  actorEmail: string;
  actorRole: UserRole;
  target: string;
  detail: string;
  outcome: 'success' | 'blocked' | 'warning';
}

export interface ManualArticle {
  id: string;
  chapter: 'general' | 'admin' | 'sdk' | 'pwa';
  title: string;
  summary: string;
  steps: string[];
  updatedAt: string;
  isCustom?: boolean;
}

export interface PortalAnnouncement {
  id: string;
  title: string;
  content: string;
  severity: 'info' | 'warning';
  active: boolean;
  createdAt: string;
}

export interface LtpsSdkConfig {
  hubUrl: string;
  portalAppId: string;
  firebaseProjectId: string;
  registryEndpoint: string;
  ssoRedirectMode: 'new-tab' | 'same-tab';
}
