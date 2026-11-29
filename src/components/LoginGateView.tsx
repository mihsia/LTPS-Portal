import { useState } from 'react';
import { ArrowRight, ChevronDown, Lock, ShieldAlert } from 'lucide-react';
import { ACCOUNT_STATUS_LABELS, ROLE_LABELS } from '../data/defaultPortalData';
import {
  buildAccountHubLoginUrl,
  type AccountHubRuntimeConfig,
} from '../lib/accountHubAuth';
import { PortalUserAccount } from '../types/portal';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginGateViewProps {
  accounts: PortalUserAccount[];
  runtimeConfig: AccountHubRuntimeConfig;
  authError: string | null;
  onLocalPreviewSignIn?: (account: PortalUserAccount) => { ok: boolean; message?: string };
}

export function LoginGateView({
  accounts,
  runtimeConfig,
  authError,
  onLocalPreviewSignIn,
}: LoginGateViewProps) {
  const [showDiagnostics, setShowDiagnostics] = useState(!runtimeConfig.isFirebaseConfigured);
  const [selectedUid, setSelectedUid] = useState<string>(
    accounts.find((a) => a.status === 'active')?.uid ?? accounts[0]?.uid ?? ''
  );
  const [localError, setLocalError] = useState<string | null>(null);

  const handleRedirectToAccountHub = () => {
    const loginUrl = buildAccountHubLoginUrl(runtimeConfig);
    if (!loginUrl) {
      setLocalError('Account Hub 網址設定無效，必須為有效的 https:// 位址。');
      return;
    }
    window.location.assign(loginUrl);
  };

  const handlePreviewSignIn = () => {
    if (!onLocalPreviewSignIn) return;
    const account = accounts.find((a) => a.uid === selectedUid);
    if (!account) return;
    const result = onLocalPreviewSignIn(account);
    if (!result.ok) {
      setLocalError(result.message ?? '此帳號目前無法登入。');
    } else {
      setLocalError(null);
    }
  };

  const combinedError = authError || localError;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10 sm:px-6">
      <div className="w-full max-w-md mx-auto space-y-6">
        <div className="space-y-2.5 text-center">
          <div className="mx-auto flex justify-center">
            <BrandMark className="w-14 h-14 shadow-sm" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            LTPS 系統入口
          </h1>
          <p className="text-sm text-slate-500">
            請透過帳號與權限中心完成單一登入驗證，系統將自動載入您被授權存取的應用程式。
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          {combinedError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 px-3.5 py-3 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl leading-relaxed"
            >
              <Lock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{combinedError}</span>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleRedirectToAccountHub}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors"
            >
              <span>使用 LTPS 帳號中心單一登入</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <p className="text-xs text-slate-400 text-center font-mono truncate">
              {runtimeConfig.hubUrl} · {runtimeConfig.appId}
            </p>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setShowDiagnostics((v) => !v)}
              aria-expanded={showDiagnostics}
              className="w-full flex items-center justify-between text-xs font-medium text-slate-600 hover:text-slate-900 py-1"
            >
              <span className="flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                <span>Account Hub 串接狀態檢核</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-slate-400 transition-transform ${
                  showDiagnostics ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showDiagnostics && (
              <div className="mt-3 space-y-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">驗證中心</span>
                  <span className="font-mono text-[11px] text-slate-800 truncate">
                    {runtimeConfig.hubUrl.replace(/^https?:\/\//, '')}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">入口代碼（appId）</span>
                  <span className="font-mono text-[11px] text-slate-800">
                    {runtimeConfig.appId}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">目標 Firebase 專案</span>
                  <span
                    className={`font-medium ${
                      runtimeConfig.isFirebaseConfigured ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {runtimeConfig.isFirebaseConfigured
                      ? runtimeConfig.firebaseConfig.projectId
                      : '尚未設定環境變數'}
                  </span>
                </div>

                {!runtimeConfig.isFirebaseConfigured && (
                  <p className="pt-2 border-t border-slate-200 text-[11px] text-slate-500 leading-relaxed">
                    上線前請於 Account Hub 註冊 <span className="font-mono">{runtimeConfig.appId}</span>{' '}
                    與此入口網址，並於 Cloudflare / GitHub 建置環境變數設定{' '}
                    <span className="font-mono">VITE_FIREBASE_API_KEY</span> 與{' '}
                    <span className="font-mono">VITE_FIREBASE_PROJECT_ID</span>（或於前端引入私有套件{' '}
                    <span className="font-mono">@ltps/account-sdk</span>）。
                  </p>
                )}
              </div>
            )}
          </div>

          {runtimeConfig.isLocalPreviewEnabled && onLocalPreviewSignIn && (
            <div className="border-t border-slate-200 pt-4 space-y-3">
              <p className="text-xs font-medium text-amber-800">
                本機開發預覽模式（僅於 VITE_ENABLE_LOCAL_PREVIEW=true 顯示）
              </p>
              <select
                aria-label="選擇開發預覽帳號"
                value={selectedUid}
                onChange={(e) => {
                  setSelectedUid(e.target.value);
                  setLocalError(null);
                }}
                className="w-full min-h-[42px] px-3 text-xs bg-white border border-slate-200 rounded-lg focus:border-blue-700"
              >
                {accounts.map((acc) => (
                  <option key={acc.uid} value={acc.uid}>
                    {acc.name}（{ROLE_LABELS[acc.role]} · {ACCOUNT_STATUS_LABELS[acc.status]}）
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handlePreviewSignIn}
                className="w-full min-h-[42px] px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                以預覽帳號進入測試
              </button>
            </div>
          )}
        </div>

        <div className="flex justify-center">
          <div className="w-full max-w-[240px]">
            <PWAInstallButton variant="sidebar" />
          </div>
        </div>
      </div>
    </div>
  );
}
