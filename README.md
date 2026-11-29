# LTPS 系統入口（LTPS Unified Portal）

整合 `ltps-account-hub`、`campus-patrol` 與 `ltps-finance-budget` 等校務應用的獨立式入口儀表板，採用 **雙專案 Firebase 架構（方案 B）**：
- **身分認證與系統權限**：連線至 `ltps-account-hub`（Google 單一登入、`accounts_getMyAccess`、`accounts_issueAppToken`）。
- **入口專屬雲端資料**：透過跨專案 Custom Token 連線至獨立 `ltps-portal` Firebase Firestore（儲存系統公告、操作手冊、自訂系統顯示設定、稽核日誌與個人釘選）。

## 本地開發

```bash
npm install
cp .env.example .env.local
# 填入 ltps-account-hub 與 ltps-portal 兩組 Firebase Web Config（未填時自動啟用離線測試模式）
npm run dev
```

## 雙專案部署設定步驟

### 步驟 1：Cloudflare Dashboard（Workers & Pages → `ltps-portal` → Settings → Builds）
- **Build command**：`npm run build`
- **Deploy command**：`npx wrangler deploy`
- **Variables and secrets（Build 變數）** 新增兩組 Firebase Web Config：
  - Account Hub（`ltps-account-hub`）：
    - `VITE_HUB_FIREBASE_API_KEY`
    - `VITE_HUB_FIREBASE_AUTH_DOMAIN`（`ltps-account-hub.firebaseapp.com`）
    - `VITE_HUB_FIREBASE_PROJECT_ID`（`ltps-account-hub`）
    - `VITE_HUB_FIREBASE_APP_ID`
  - Portal 獨立專案（`ltps-portal`）：
    - `VITE_FIREBASE_API_KEY`
    - `VITE_FIREBASE_AUTH_DOMAIN`（`ltps-portal.firebaseapp.com`）
    - `VITE_FIREBASE_PROJECT_ID`（`ltps-portal`）
    - `VITE_FIREBASE_APP_ID`（請填 Firebase Console 真實 Web App ID）

> 註：`.github/workflows/deploy-cloudflare.yml` 已調整為僅執行型別檢查與建置驗證（CI），正式部署由 Cloudflare Dashboard Git Builds 統一處理，避免重複部署覆蓋環境變數。

### 步驟 2：Firebase Authorized domains
前往 **Firebase Console → `ltps-account-hub` → Authentication → Settings → Authorized domains**，新增：
- `ltps-portal.<你的子網域>.workers.dev`（以及自訂網域，若有設定）

### 步驟 3：獨立 `ltps-portal` Firestore 與跨專案換證金鑰
1. 在 Firebase Console 建立 `ltps-portal` 的 Firestore 資料庫（建議位置 `asia-east1`，正式環境模式），並部署本專案的安全規則：
   ```bash
   firebase deploy --only firestore:rules --project ltps-portal
   ```
2. 從 **Firebase Console → `ltps-portal` → 專案設定 → 服務帳戶 → 產生新的私密金鑰** 下載 JSON，將其加入 `ltps-account-hub` 的 `APP_SERVICE_ACCOUNTS` Secret（鍵名為 `"ltps-portal"`），並重新部署 `ltps-account-hub` Cloud Functions 與初始化 `/apps/portal`：
   ```bash
   # 在 ltps-account-hub 專案目錄執行
   firebase deploy --only functions --project ltps-account-hub
   npm run init:apps
   ```
