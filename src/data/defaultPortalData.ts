import {
  AuditLogCategory,
  AuditLogEntry,
  LtpsSdkConfig,
  ManualArticle,
  PortalAnnouncement,
  PortalApp,
  PortalUserAccount,
  UserRole,
} from '../types/portal';

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: '系統管理員',
  staff: '一般教職員',
  finance: '財務總務',
  security: '校園巡檢',
};

export const STATUS_LABELS = {
  active: '正常運作',
  maintenance: '維護中',
  beta: '測試中',
} as const;

export const ACCOUNT_STATUS_LABELS = {
  active: '啟用中',
  suspended: '已停用',
} as const;

export const AUDIT_CATEGORY_LABELS: Record<AuditLogCategory, string> = {
  auth: '驗證登入',
  app: '應用操作',
  account: '帳號權限',
  announcement: '公告異動',
  sso: 'SSO 設定',
};

export const MANUAL_CHAPTER_LABELS: Record<ManualArticle['chapter'], string> = {
  general: '一般使用指南',
  admin: '管理員維運手冊',
  sdk: 'SDK 串接規範',
  pwa: 'PWA 行動安裝',
};

import { CURRENT_PORTAL_DATE, CURRENT_PORTAL_VERSION } from './changelog';

export const PORTAL_VERSION = CURRENT_PORTAL_VERSION;
export const PORTAL_UPDATED_DATE = CURRENT_PORTAL_DATE;

export const DEFAULT_SDK_CONFIG: LtpsSdkConfig = {
  hubUrl: 'https://ltps-account-hub.mihsia.workers.dev',
  portalAppId: 'portal',
  firebaseProjectId: 'ltps-portal',
  registryEndpoint: '/api/portal/apps',
  ssoRedirectMode: 'new-tab',
};

export const DEFAULT_APPS: PortalApp[] = [
  {
    appId: 'ltps-account-hub',
    name: '利澤國小校級帳號管理中心',
    shortName: '帳號管理中心',
    description:
      '管理跨系統單一登入（SSO）、註冊應用程式代碼（appId）、對應 Firebase 專案與使用者角色權限。',
    url: 'https://ltps-account-hub.mihsia.workers.dev',
    category: '系統與權限',
    platform: 'Cloudflare Workers',
    firebaseProjectId: 'ltps-account-hub',
    status: 'active',
    allowedRoles: ['admin'],
    icon: 'shield',
    colorTheme: 'forest',
    order: 1,
    updatedAt: '2026-11-30',
  },
  {
    appId: 'patrol',
    name: '利澤國小教學巡堂系統',
    shortName: '校園教學巡堂',
    description:
      '課表管理、日常巡堂紀錄、缺曠與校園事件通報。',
    url: 'https://campus-patrol.mihsia.workers.dev',
    category: '校園安全',
    platform: 'Cloudflare Workers',
    firebaseProjectId: 'ltps-campus-patrol-73d3d',
    status: 'active',
    allowedRoles: ['admin', 'staff', 'security'],
    icon: 'clipboard',
    colorTheme: 'teal',
    order: 2,
    updatedAt: '2026-11-30',
  },
  {
    appId: 'finance',
    name: '利澤國小基金預算管理系統',
    shortName: '基金預算系統',
    description:
      '年度校務基本資料、歲入歲出、預算書表與議會報表填報系統。',
    url: 'https://ltps-finance-budget.web.app',
    category: '財務總務',
    platform: 'Firebase Hosting',
    firebaseProjectId: 'ltps-finance-budget',
    status: 'active',
    allowedRoles: ['admin', 'finance'],
    icon: 'wallet',
    colorTheme: 'amber',
    order: 3,
    updatedAt: '2026-11-30',
  },
  {
    appId: 'board',
    name: '校長儀表板',
    shortName: '校長儀表板',
    description:
      '校務即時彙整統計儀表板（/board）。',
    url: 'https://ltps-finance-budget.web.app/board',
    category: '校務決策',
    platform: 'Firebase Hosting',
    firebaseProjectId: 'ltps-finance-budget',
    status: 'active',
    allowedRoles: ['admin', 'finance'],
    icon: 'bar-chart',
    colorTheme: 'cobalt',
    order: 4,
    updatedAt: '2026-11-30',
  },
];

export const DEFAULT_ACCOUNTS: PortalUserAccount[] = [
  {
    uid: 'ltps_admin_01',
    name: '系統管理員',
    email: 'admin@ltps.edu.tw',
    department: '資訊組',
    role: 'admin',
    status: 'active',
    extraAppIds: [],
    lastLoginAt: '2026-11-29 08:30:12',
    createdAt: '2026-09-01',
  },
  {
    uid: 'ltps_staff_14',
    name: '王怡君',
    email: 'yichun.wang@ltps.edu.tw',
    department: '教務處',
    role: 'staff',
    status: 'active',
    extraAppIds: [],
    lastLoginAt: '2026-11-29 08:12:45',
    createdAt: '2026-09-05',
  },
  {
    uid: 'ltps_fin_03',
    name: '陳志明',
    email: 'chihming.chen@ltps.edu.tw',
    department: '會計室',
    role: 'finance',
    status: 'active',
    extraAppIds: [],
    lastLoginAt: '2026-11-28 16:40:09',
    createdAt: '2026-09-05',
  },
  {
    uid: 'ltps_sec_08',
    name: '林建宏',
    email: 'chienhung.lin@ltps.edu.tw',
    department: '總務處安全組',
    role: 'security',
    status: 'active',
    extraAppIds: [],
    lastLoginAt: '2026-11-29 07:05:33',
    createdAt: '2026-09-12',
  },
];

export const DEFAULT_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-init-03',
    timestamp: '2026-11-29 08:30:12',
    category: 'auth',
    action: 'SSO 單一登入成功',
    actorName: '系統管理員',
    actorEmail: 'admin@ltps.edu.tw',
    actorRole: 'admin',
    target: 'ltps-portal',
    detail: '透過 ltps-account-hub 完成身分驗證並建立本機工作階段。',
    outcome: 'success',
  },
  {
    id: 'log-init-02',
    timestamp: '2026-11-29 08:14:02',
    category: 'app',
    action: '開啟子系統',
    actorName: '王怡君',
    actorEmail: 'yichun.wang@ltps.edu.tw',
    actorRole: 'staff',
    target: 'campus-patrol',
    detail: '由入口儀表板開啟校園巡檢系統。',
    outcome: 'success',
  },
  {
    id: 'log-init-01',
    timestamp: '2026-11-28 17:20:44',
    category: 'sso',
    action: '註冊系統清單同步',
    actorName: '系統管理員',
    actorEmail: 'admin@ltps.edu.tw',
    actorRole: 'admin',
    target: '/api/portal/apps',
    detail: '完成 3 個核心校務系統（帳號中心、校園巡檢、財務預算）之基礎設定。',
    outcome: 'success',
  },
];

export const DEFAULT_ANNOUNCEMENTS: PortalAnnouncement[] = [
  {
    id: 'notice-sso-portal',
    title: '統一應用入口已啟用',
    content:
      '所有接入 @ltps/account-sdk 的校務系統皆會依帳號權限自動顯示，支援手機與電腦安裝為 PWA 桌面應用。',
    severity: 'info',
    active: true,
    createdAt: '2026-11-29',
  },
];

export const DEFAULT_MANUAL_ARTICLES: ManualArticle[] = [
  {
    id: 'manual-gen-1',
    chapter: 'general',
    title: '如何登入與開啟校務系統',
    summary: '透過單一入口免記憶各系統網址，一鍵免重登開啟授權應用程式。',
    steps: [
      '開啟 LTPS 系統入口並透過帳號與權限中心完成單一登入（SSO）。',
      '於「應用總覽」即可看到您目前帳號被授權使用的所有系統卡片。',
      '點擊卡片右下角「開啟系統」，即會以新分頁或當前分頁自動攜帶驗證狀態進入子系統。',
      '常用的系統可點擊右上角圖釘按鈕「釘選」，方便每日優先存取。',
    ],
    updatedAt: '2026-11-29',
  },
  {
    id: 'manual-gen-2',
    chapter: 'general',
    title: '快速搜尋與鍵盤捷徑',
    summary: '當未來校務系統數量增加時，可利用快捷鍵與分類篩選快速定位。',
    steps: [
      '在桌面版任一頁面按下 Ctrl + K（Mac 為 ⌘ + K），可立即開啟全域快速啟動面板。',
      '在「應用總覽」頁面按下斜線鍵 /，游標會直接聚焦於搜尋欄，輸入中文名稱或 appId 即可即時過濾。',
      '點選上方分類按鈕（全部系統、已釘選、校園安全、財務總務等）可縮小瀏覽範圍，亦可切換卡片或清單檢視。',
    ],
    updatedAt: '2026-11-29',
  },
  {
    id: 'manual-admin-1',
    chapter: 'admin',
    title: '新系統上線與註冊流程',
    summary: '標準化將新開發的 Workers 或 Firebase 系統加入入口的 4 個步驟。',
    steps: [
      '先於帳號與權限中心（ltps-account-hub）建立新系統的 appId 與對應的目標 Firebase 專案 ID。',
      '於本入口左側進入「系統註冊表」，點擊「註冊新系統」並填寫 appId、系統名稱、網址與預設授權角色。',
      '若需與後端同步，可點選「匯出 JSON」將註冊表結構更新至 Account Hub，或直接透過「測試遠端清單同步」拉取最新清單。',
      '系統註冊後，所有屬於該授權角色的教職員重新整理入口後即可看見，無需修改前端程式碼。',
    ],
    updatedAt: '2026-11-29',
  },
  {
    id: 'manual-admin-2',
    chapter: 'admin',
    title: '帳號停用、角色矩陣與系統日誌稽核',
    summary: '說明如何調整個別帳號存取權限，並透過稽核日誌追蹤異動紀錄。',
    steps: [
      '進入「帳號權限控管」，可新增人員帳號、指派角色（系統管理員、一般教職員、財務總務、校園巡檢）或針對單一帳號加上額外授權系統。',
      '若人員離職或職務異動，將帳號狀態切換為「已停用」即可立即封鎖該帳號登入入口。',
      '頁面下方的「角色 × 系統權限矩陣」可直接勾選調整各角色對應的系統存取權，修改會即時寫入系統日誌。',
      '定期至「系統日誌」依事件分類檢視登入、開啟系統與權限異動紀錄，並可匯出 CSV 留存備查。',
    ],
    updatedAt: '2026-11-29',
  },
  {
    id: 'manual-sdk-1',
    chapter: 'sdk',
    title: '前端接入 @ltps/account-sdk 與清單端點規範',
    summary: '提供開發者將獨立入口（方案 B）正式串接至 ltps-account-hub 的技術要點。',
    steps: [
      '前往「SSO 串接設定」填入本入口的 appId（預設 ltps-portal）與目標 Firebase 專案 ID。',
      '複製「@ltps/account-sdk 接入」頁籤產生的初始化程式碼，在專案啟動時呼叫 ltpsAccount.requireLogin() 取得 Firebase Auth 與 idToken。',
      '於 ltps-account-hub 新增 GET /api/portal/apps 端點，驗證 Bearer Token 後僅回傳該使用者有權限進入的 apps 陣列。',
      '在各子系統（校園巡檢、財務預算）頂部列加入「返回入口」按鈕，提升跨系統切換的一致性。',
    ],
    updatedAt: '2026-11-29',
  },
  {
    id: 'manual-pwa-1',
    chapter: 'pwa',
    title: '安裝為手機與電腦桌面應用程式（PWA）',
    summary: '將 LTPS 系統入口固定於手機主畫面或電腦桌面，獲得近似原生 App 的全螢幕啟動體驗與離線快取能力。',
    steps: [
      'Android / Chrome / Edge 使用者：點擊側邊欄或本頁面的「安裝應用程式」按鈕，並確認安裝即可建立桌面圖示。',
      'iPhone / iPad（Safari）使用者：點擊瀏覽器底部的「分享」圖示，向下滑動選擇「加入主畫面」，再點選右上角「新增」。',
      '安裝後從主畫面開啟將隱藏瀏覽器網址列，並自動快取系統入口介面與已載入的系統清單，網路暫時中斷時仍可查閱手冊與系統資訊。',
    ],
    updatedAt: '2026-11-29',
  },
];

export const DEFAULT_CATEGORIES = [
  '系統與權限',
  '校園安全',
  '財務總務',
  '教務行政',
  '學務輔導',
  '其他應用',
];
