export type ChangelogCategory = 'feature' | 'fix' | 'perf' | 'infra';

export interface ChangelogEntry {
  version: string;
  date: string;
  category: ChangelogCategory;
  title: string;
  summary: string;
  highlights: string[];
}

export const CURRENT_PORTAL_VERSION = 'v1.2.1';
export const CURRENT_PORTAL_DATE = '2026-12-01';

export const CHANGELOG_CATEGORY_LABELS: Record<ChangelogCategory, string> = {
  feature: '新增功能',
  fix: '問題修正',
  perf: '效能優化',
  infra: '架構與部署',
};

export const CHANGELOG_ENTRIES: ChangelogEntry[] = [
  {
    version: 'v1.2.1',
    date: '2026-12-01',
    category: 'fix',
    title: '啟用「舵內海天星盤」利澤靠海專屬品牌圖示，並徹底消除登入與載入頁方形陰影角',
    summary:
      '結合利澤靠海地域特色與校務導航意象，全面換裝「舵內海天星盤（2B）」專屬識別圖示，同時將 BrandMark 改以 HTML 圓角容器包覆並更新全套高解析度 PWA / Favicon 圖檔。',
    highlights: [
      '專屬品牌識別（舵內海天星盤）：保留八向圓頭船舵與正北暖金領航星，將太平洋海天波紋收進舵心圓盤，搭配暖米白底與子系統形成清晰母入口區隔。',
      '徹底修正方形陰影四角：改由外層 <span> 容器承接 rounded-[25%]、overflow-hidden 與陰影樣式，解決部分瀏覽器在登入頁、載入頁對 <svg> 繪製方形陰影外框的問題。',
      '全套圖檔與快取更新：以瀏覽器向量引擎重新產製 favicon-32x32、apple-touch-icon、pwa-192/512 與 maskable 安全區圖檔，並推進圖示快取版本至 ?v=4。',
    ],
  },
  {
    version: 'v1.2.0',
    date: '2026-12-01',
    category: 'feature',
    title: '新增「版本日誌」模組，對齊全校校務系統版本演進檢視體驗',
    summary:
      '比照利澤國小校務系統家族一致的卡片式版本日誌版型，新增由新到舊的系統演進紀錄頁面，支援依類別篩選與關鍵字即時檢索，並與左下角版本號單一來源同步。',
    highlights: [
      '版本演進時間軸：採柔和分色卡片呈現版本徽章、發布日期、最新版本標籤與重點異動清單，讓全校教職員與管理員快速掌握系統更新。',
      '多維度篩選搜尋：提供「全部紀錄／新增功能／問題修正／效能優化／架構與部署」分段膠囊篩選，搭配版本號與關鍵字即時過濾。',
      '全角色可查閱：一般教職員頂部導覽列、行動版底部導覽、⌘K 快速啟動與管理員側邊欄（含點擊左下角版本號）皆可一鍵開啟版本日誌。',
      '導覽與視覺細節修整：側邊欄依功能劃分為「個人入口／系統管理／安全稽核／說明紀錄」四大區塊並統一為工整 4 字命名；修正 BrandMark 圓角陰影裁切，消除登入與載入頁面的方形四角痕跡。',
    ],
  },
  {
    version: 'v1.1.2',
    date: '2026-11-30',
    category: 'fix',
    title: '換裝「方案 D」四色校務格品牌圖示、破除 PWA 快取並修復 CI 依賴衝突',
    summary:
      '全面重設計 LTPS 系統入口識別圖示以提升桌面與分頁辨識度，加入圖示版本參數與 manifest no-cache 標頭避免瀏覽器卡住舊圖示，並排除 GitHub Actions npm 安裝衝突。',
    highlights: [
      '品牌圖示升級（方案 D）：改用溫潤米白底搭配森林綠、暖琥珀、湖水青、沉穩湛藍四色圓角方格，與深色校務子系統形成清晰明暗反差，同步產製全套 SVG 與 5 種高解析 PNG（含 iOS 與 Android Maskable）。',
      '破除圖示快取：於 index.html 與 PWA manifest 圖示路徑加上版本查詢參數（?v=2），並將 /manifest.webmanifest 與 /index.html 設為 Cache-Control: no-cache。',
      '修復 CI 建置：移除 package.json 中與 Vite 8 衝突的過舊 esbuild@^0.25.0 開發依賴，讓 GitHub Actions 型別檢查與建置驗證穩定綠燈。',
    ],
  },
  {
    version: 'v1.1.0',
    date: '2026-11-30',
    category: 'feature',
    title: '改版為 macOS Launchpad 風格 App Launcher，並統一利澤校務視覺與頂部列配置',
    summary:
      '重新聚焦「校務應用程式啟動器」核心定位，導入大圓角 Squircle 高辨識圖示網格與精簡短名稱機制，同時將整體色系、右上角身分膠囊與極簡左下角全面對齊帳號管理中心。',
    highlights: [
      'Launchpad 應用啟動器：頂部配置 Spotlight 搜尋列（/ 快捷聚焦）、橫向分類膠囊與「⋯」檢視／釘選整理選單；主畫布以細分隔線區分「常用系統」與「其他授權系統」，點擊圖示即可直接開啟。',
      '高識別度圖示與短名系統：內建 10 組精選漸層配色與核心系統專屬徽章（帳號中心盾牌、財務 LZ 圓徽、巡堂打勾板、校長儀表板），自動去除重複校名前綴並於系統註冊表提供即時預覽。',
      '頂部列與側邊欄重整：統一全寬頂部列並將 ⌘K 快速啟動、Google 頭像身分膠囊與登出置於右上角；左下角極簡化為版本號與連線狀態點，移除重複管理鈕。',
      '全站品牌色統一：全面切換為溫潤米白底（#F5F3EE）、森林深綠主色（#1F5F52）與柔和米灰邊框（#E5E1D8），與校務家族系統視覺完全一致。',
    ],
  },
  {
    version: 'v1.0.1',
    date: '2026-11-29',
    category: 'infra',
    title: '接入雙專案 Firebase SSO（Account Hub 單一登入 ＋ 獨立 ltps-portal Firestore）',
    summary:
      '採用方案 B 跨專案認證架構，透過 ltps-account-hub 完成全校 Google 單一登入與系統權限同步，並以 Custom Token 換證安全讀寫獨立 ltps-portal Firestore 雲端資料。',
    highlights: [
      'Account Hub SSO 整合：串接 Google 彈窗登入、密碼連結流程與 accounts_getMyAccess，即時監聽 claimsVersion 變化自動同步授權系統清單。',
      '獨立專案雲端同步：透過 accounts_issueAppToken("portal") 換發 ltps-portal 專案 Custom Token，雲端保存公告、操作手冊、系統顯示設定、個人釘選與稽核日誌。',
      '安全標頭與部署治理：補齊 Cross-Origin-Opener-Policy: same-origin-allow-popups 標頭與 ltps-portal firestore.rules；將 GitHub Actions 改為僅做 CI 驗證，由 Cloudflare Git Builds 統一注入環境變數與部署。',
    ],
  },
  {
    version: 'v1.0.0',
    date: '2026-11-29',
    category: 'feature',
    title: '建立 LTPS 校務系統統一入口儀表板與 PWA 離線安裝基礎架構',
    summary:
      '打造整合多套校務系統的獨立式入口平台，內建一般使用者與系統管理員雙身分分層介面、快速搜尋指令面板、操作手冊、公告與 PWA 桌面／手機安裝能力。',
    highlights: [
      '雙身分介面隔離：一般教職員呈現極簡無干擾入口；管理員具備管理總覽、系統註冊表、帳號權限控管、稽核日誌、公告管理與 SSO 串接設定。',
      '快速操作體驗：支援 ⌘K / Ctrl+K 全域快速啟動面板、行動版底部導覽列與 RWD 響應式版面。',
      'PWA 離線支援：內建 Service Worker 自動更新、離線提示條與電腦／iOS 主畫面安裝引導。',
    ],
  },
];
