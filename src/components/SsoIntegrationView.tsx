import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { FIREBASE_ENV_STATUS } from '../lib/firebase';
import {
  fetchRemoteRegistry,
  generateAppSwitcherSnippet,
  generateHubApiSchema,
  generateSdkSnippet,
  isSafeHttpUrl,
} from '../services/ltpsAuth';
import { LtpsSdkConfig, PortalApp } from '../types/portal';

interface SsoIntegrationViewProps {
  sdkConfig: LtpsSdkConfig;
  apps: PortalApp[];
  onSaveConfig: (config: LtpsSdkConfig) => void;
  onSyncRemoteApps: (apps: PortalApp[]) => void;
  onResetDefaults: () => void;
  onNotify: (message: string) => void;
  onRefreshHubSync?: () => Promise<{ ok: boolean; message: string }>;
  portalCloudStatus?: {
    connected: boolean;
    message: string;
  };
}

type CodeTab = 'sdk' | 'schema' | 'switcher';

export function SsoIntegrationView({
  sdkConfig,
  apps,
  onSaveConfig,
  onSyncRemoteApps,
  onResetDefaults,
  onNotify,
  onRefreshHubSync,
  portalCloudStatus,
}: SsoIntegrationViewProps) {
  const [draft, setDraft] = useState<LtpsSdkConfig>(sdkConfig);
  const [configError, setConfigError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [activeTab, setActiveTab] = useState<CodeTab>('sdk');
  const [copiedTab, setCopiedTab] = useState<CodeTab | null>(null);

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    if (!isSafeHttpUrl(draft.hubUrl)) {
      setConfigError('Account Hub 網址必須為有效的 https:// 或 http:// 位址。');
      return;
    }
    if (!draft.portalAppId.trim()) {
      setConfigError('請填入此入口系統在 Account Hub 註冊的 appId。');
      return;
    }
    setConfigError(null);
    onSaveConfig({
      ...draft,
      hubUrl: draft.hubUrl.trim().replace(/\/+$/, ''),
      portalAppId: draft.portalAppId.trim(),
      firebaseProjectId: draft.firebaseProjectId.trim(),
      registryEndpoint: draft.registryEndpoint.trim().startsWith('/')
        ? draft.registryEndpoint.trim()
        : `/${draft.registryEndpoint.trim()}`,
    });
    onNotify('已儲存 @ltps/account-sdk 連線設定');
  };

  const handleTestSync = async () => {
    setSyncing(true);
    setSyncFeedback(null);
    if (FIREBASE_ENV_STATUS.hubConfigured && onRefreshHubSync) {
      const result = await onRefreshHubSync();
      setSyncing(false);
      setSyncFeedback(result);
      onNotify(result.message);
      return;
    }
    const result = await fetchRemoteRegistry(draft);
    setSyncing(false);
    setSyncFeedback({ ok: result.ok, message: result.message });
    if (result.ok && result.apps) {
      onSyncRemoteApps(result.apps);
      onNotify(result.message);
    }
  };

  const activeSnippet =
    activeTab === 'sdk'
      ? generateSdkSnippet(draft)
      : activeTab === 'schema'
        ? generateHubApiSchema(apps)
        : generateAppSwitcherSnippet(draft);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeSnippet);
      setCopiedTab(activeTab);
      onNotify('已複製程式碼至剪貼簿');
      window.setTimeout(() => setCopiedTab(null), 1800);
    } catch {
      onNotify('無法自動複製，請手動選取內容。');
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            SSO 與雙專案 Firebase 串接設定
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            檢視 Account Hub（身分與系統權限）及獨立 ltps-portal 專案（公告／手冊雲端同步）連線狀態。
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            onResetDefaults();
            onNotify('已還原預設系統與設定');
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:text-slate-900 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>還原預設資料</span>
        </button>
      </div>

      {/* 雙專案即時連線診斷卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                Account Hub SSO（登入與權限來源）
              </h2>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full border ${
                FIREBASE_ENV_STATUS.hubConfigured
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {FIREBASE_ENV_STATUS.hubConfigured ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>已設定</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>未設定</span>
                </>
              )}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            專案 ID：
            <span className="font-mono text-slate-900">
              {FIREBASE_ENV_STATUS.hubProjectId || '（尚未設定 VITE_HUB_FIREBASE_PROJECT_ID）'}
            </span>
          </p>
          <p className="text-xs text-slate-500">
            負責 Google 單一登入、即時同步 <code className="font-mono">/apps</code> 系統清單與呼叫{' '}
            <code className="font-mono">accounts_issueAppToken</code> 簽發跨專案憑證。
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-900">
                獨立 ltps-portal Firestore（入口雲端資料）
              </h2>
            </div>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-medium rounded-full border ${
                portalCloudStatus?.connected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              {portalCloudStatus?.connected ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>已連線同步</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>待完成換證</span>
                </>
              )}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            專案 ID：
            <span className="font-mono text-slate-900">
              {FIREBASE_ENV_STATUS.portalProjectId || '（尚未設定 VITE_FIREBASE_PROJECT_ID）'}
            </span>
          </p>
          {FIREBASE_ENV_STATUS.portalAppIdPlaceholder && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
              偵測到 <code className="font-mono">VITE_FIREBASE_APP_ID</code> 仍為範例佔位值，請於 Cloudflare Builds 改填實際的 Firebase Web App ID。
            </p>
          )}
          <p className="text-xs text-slate-500">
            {portalCloudStatus?.message ||
              '存放系統公告、操作手冊、自訂系統顯示設定與個人釘選偏好。'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start">
        <section
          aria-label="連線參數設定"
          className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-6"
        >
          <h2 className="text-sm font-semibold text-slate-900 mb-4">入口身分與端點參數</h2>

          <form onSubmit={handleSave} className="space-y-4">
            {configError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg"
              >
                {configError}
              </div>
            )}

            <div>
              <label
                htmlFor="hub-url"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Account Hub 網址
              </label>
              <input
                id="hub-url"
                type="url"
                required
                value={draft.hubUrl}
                onChange={(e) => setDraft({ ...draft, hubUrl: e.target.value })}
                className="w-full h-10 px-3 font-mono text-xs bg-white border border-slate-200 rounded-lg focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="portal-app-id"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                本入口系統代碼（appId）
              </label>
              <input
                id="portal-app-id"
                type="text"
                required
                value={draft.portalAppId}
                onChange={(e) => setDraft({ ...draft, portalAppId: e.target.value })}
                className="w-full h-10 px-3 font-mono text-xs bg-white border border-slate-200 rounded-lg focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="firebase-project-id"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                目標 Firebase 專案 ID
              </label>
              <input
                id="firebase-project-id"
                type="text"
                required
                value={draft.firebaseProjectId}
                onChange={(e) => setDraft({ ...draft, firebaseProjectId: e.target.value })}
                className="w-full h-10 px-3 font-mono text-xs bg-white border border-slate-200 rounded-lg focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="registry-endpoint"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                授權清單 API 路徑（備援 REST）
              </label>
              <input
                id="registry-endpoint"
                type="text"
                required
                value={draft.registryEndpoint}
                onChange={(e) => setDraft({ ...draft, registryEndpoint: e.target.value })}
                className="w-full h-10 px-3 font-mono text-xs bg-white border border-slate-200 rounded-lg focus:border-blue-700"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                子系統開啟方式
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, ssoRedirectMode: 'new-tab' })}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                    draft.ssoRedirectMode === 'new-tab'
                      ? 'border-blue-700 bg-blue-50 text-blue-900'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  開新分頁（建議）
                </button>
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, ssoRedirectMode: 'same-tab' })}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                    draft.ssoRedirectMode === 'same-tab'
                      ? 'border-blue-700 bg-blue-50 text-blue-900'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  同分頁跳轉
                </button>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] rounded-lg transition-colors whitespace-nowrap"
              >
                儲存設定
              </button>
              <button
                type="button"
                disabled={syncing}
                onClick={handleTestSync}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {syncing
                    ? '同步中...'
                    : FIREBASE_ENV_STATUS.hubConfigured
                      ? '立即同步 Account Hub'
                      : '測試遠端清單同步'}
                </span>
              </button>
            </div>

            {syncFeedback && (
              <div
                role="status"
                className={`px-3.5 py-2.5 text-xs rounded-lg border ${
                  syncFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {syncFeedback.message}
              </div>
            )}
          </form>
        </section>

        <section
          aria-label="串接程式碼範本"
          className="xl:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden"
        >
          <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setActiveTab('sdk')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'sdk'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                @ltps/account-sdk 接入
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('schema')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'schema'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Hub API 回傳格式
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('switcher')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'switcher'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                子系統切換器參考
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              {copiedTab === activeTab ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>已複製</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>複製範本</span>
                </>
              )}
            </button>
          </div>

          <div className="p-5 bg-slate-950 text-slate-100 overflow-x-auto">
            <pre className="font-mono text-xs leading-6 whitespace-pre">
              <code>{activeSnippet}</code>
            </pre>
          </div>

          <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50/70 text-xs text-slate-600 leading-relaxed">
            雙專案架構說明：前端透過 <span className="font-mono text-slate-800">ltps-account-hub</span> 完成 Google SSO 與權限同步，並透過{' '}
            <span className="font-mono text-slate-800">accounts_issueAppToken(&apos;{draft.portalAppId}&apos;)</span> 換發{' '}
            <span className="font-mono text-slate-800">{draft.firebaseProjectId}</span> Custom Token 讀寫入口專屬 Firestore。
          </div>
        </section>
      </div>
    </div>
  );
}
