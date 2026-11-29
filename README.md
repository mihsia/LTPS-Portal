# LTPS 系統入口（LTPS Unified Portal）

整合 `ltps-account-hub`、`campus-patrol` 與 `ltps-finance-budget` 等校務應用的獨立式入口儀表板，支援 RWD 響應式版面、PWA 離線安裝、雙身分（一般使用者／系統管理員）介面控管、系統日誌與操作手冊。

## 本地開發

```bash
npm install
npm run dev
```

## 佈署至 GitHub 與 Cloudflare

### 步驟 1：推送至 GitHub
1. 使用 AI Studio 右上角的「Save to GitHub」功能，或下載專案壓縮檔後於本機執行：
   ```bash
   git init
   git add .
   git commit -m "Initial commit: LTPS Portal"
   git branch -M main
   git remote add origin https://github.com/<你的帳號>/ltps-portal.git
   git push -u origin main
   ```

### 步驟 2：佈署至 Cloudflare（二擇一）

#### 方式 A：Cloudflare Dashboard 直接連動 GitHub（最簡單）
1. 登入 Cloudflare Dashboard → **Workers & Pages** → **Create** → 匯入你的 `ltps-portal` GitHub 儲存庫。
2. 建置設定：
   * **Build command**：`npm run build`
   * **Deploy command**（Workers）：`npx wrangler deploy`（若選 Pages 則 Output directory 填 `dist`）
3. 佈署完成後即可取得 `https://ltps-portal.<你的子網域>.workers.dev`。

#### 方式 B：使用本專案內建 GitHub Actions 自動佈署
1. 在 GitHub 儲存庫前往 **Settings → Secrets and variables → Actions**，新增兩組 Secret：
   * `CLOUDFLARE_API_TOKEN`（具備 Workers Scripts Edit 權限）
   * `CLOUDFLARE_ACCOUNT_ID`
2. 之後每次推送至 `main` 分支，`.github/workflows/deploy-cloudflare.yml` 會自動執行型別檢查、建置並佈署至 Cloudflare Workers。
