import { useState } from 'react';
import { ArrowUpRight, Lock } from 'lucide-react';
import { ACCOUNT_STATUS_LABELS, ROLE_LABELS } from '../data/defaultPortalData';
import { LtpsSdkConfig, PortalUserAccount } from '../types/portal';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginGateViewProps {
  accounts: PortalUserAccount[];
  sdkConfig: LtpsSdkConfig;
  onSignIn: (account: PortalUserAccount) => { ok: boolean; message?: string };
}

export function LoginGateView({
  accounts,
  sdkConfig,
  onSignIn,
}: LoginGateViewProps) {
  const [selectedUid, setSelectedUid] = useState<string>(
    accounts.find((a) => a.status === 'active')?.uid ?? accounts[0]?.uid ?? ''
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const hubLoginUrl = `${sdkConfig.hubUrl.replace(/\/+$/, '')}/?appId=${encodeURIComponent(
    sdkConfig.portalAppId
  )}&redirect=${encodeURIComponent(
    typeof window !== 'undefined' ? window.location.origin : ''
  )}`;

  const handleLocalSignIn = () => {
    const account = accounts.find((a) => a.uid === selectedUid);
    if (!account) return;
    const result = onSignIn(account);
    if (!result.ok) {
      setErrorMessage(result.message ?? '此帳號目前無法登入。');
    } else {
      setErrorMessage(null);
    }
  };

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
            透過帳號與權限中心完成單一登入後，即可存取您的授權校務系統。
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
          <div className="space-y-2">
            <a
              href={hubLoginUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors"
            >
              <span>前往 Account Hub 單一登入</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <p className="text-xs text-slate-400 text-center font-mono truncate">
              {sdkConfig.hubUrl} · {sdkConfig.portalAppId}
            </p>
          </div>

          <div className="relative flex items-center">
            <div className="flex-1 border-t border-slate-200" />
            <span className="px-3 text-xs text-slate-400">或選擇本機測試帳號進入</span>
            <div className="flex-1 border-t border-slate-200" />
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg"
            >
              <Lock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="login-account-select"
              className="block text-xs font-medium text-slate-700"
            >
              選擇校務帳號（驗證權限與停用狀態）
            </label>
            <select
              id="login-account-select"
              value={selectedUid}
              onChange={(e) => {
                setSelectedUid(e.target.value);
                setErrorMessage(null);
              }}
              className="w-full min-h-[44px] px-3 text-sm bg-white border border-slate-200 rounded-xl focus:border-blue-700"
            >
              {accounts.map((acc) => (
                <option key={acc.uid} value={acc.uid}>
                  {acc.name}（{ROLE_LABELS[acc.role]} · {acc.department} ·{' '}
                  {ACCOUNT_STATUS_LABELS[acc.status]}）
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleLocalSignIn}
            className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
          >
            以此帳號登入入口
          </button>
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
