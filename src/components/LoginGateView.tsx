import { useState, type FormEvent } from 'react';
import type { AuthCredential } from 'firebase/auth';
import { AlertTriangle, ArrowUpRight, KeyRound, Loader2, Lock } from 'lucide-react';
import { ACCOUNT_STATUS_LABELS, ROLE_LABELS } from '../data/defaultPortalData';
import { FIREBASE_ENV_STATUS } from '../lib/firebase';
import {
  HubGoogleLinkRequiredError,
  mapFirebaseAuthError,
  signInWithHubGoogle,
  signInWithHubPassword,
} from '../services/accountHubClient';
import { LtpsSdkConfig, PortalUserAccount } from '../types/portal';
import { BrandMark } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginGateViewProps {
  accounts: PortalUserAccount[];
  sdkConfig: LtpsSdkConfig;
  onSignIn: (account: PortalUserAccount) => { ok: boolean; message?: string };
  externalError?: string | null;
}

function GoogleLogoIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.14-4.06 1.14-3.12 0-5.77-2.11-6.72-4.96H1.29v3.09A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.55.38-2.27V6.64H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.36l3.99-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.64l3.99 3.09c.95-2.85 3.6-4.96 6.72-4.96z"
      />
    </svg>
  );
}

export function LoginGateView({
  accounts,
  sdkConfig,
  onSignIn,
  externalError = null,
}: LoginGateViewProps) {
  const [selectedUid, setSelectedUid] = useState<string>(
    accounts.find((a) => a.status === 'active')?.uid ?? accounts[0]?.uid ?? ''
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [pendingGoogleCred, setPendingGoogleCred] = useState<AuthCredential | null>(null);

  const isHubLive = FIREBASE_ENV_STATUS.hubConfigured;
  const activeError = errorMessage || externalError;

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await signInWithHubGoogle();
    } catch (err: unknown) {
      if (err instanceof HubGoogleLinkRequiredError) {
        setPendingGoogleCred(err.credential);
        setEmailInput(err.email);
        setShowPasswordForm(true);
        setErrorMessage(err.message);
      } else {
        const e = err as { code?: string; message?: string };
        const mapped = mapFirebaseAuthError(e?.code, 'sign-in');
        if (mapped) setErrorMessage(mapped);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!emailInput.trim() || !passwordInput) {
      setErrorMessage('請輸入電子郵件與密碼。');
      return;
    }
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await signInWithHubPassword(emailInput, passwordInput, pendingGoogleCred);
      setPendingGoogleCred(null);
      setPasswordInput('');
    } catch (err: unknown) {
      const e = err as { code?: string };
      const mapped = mapFirebaseAuthError(
        e?.code,
        pendingGoogleCred ? 'link' : 'sign-in'
      );
      if (mapped) setErrorMessage(mapped);
    } finally {
      setSubmitting(false);
    }
  };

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
    <div className="min-h-screen bg-[#F5F3EE] flex flex-col justify-center px-4 py-10 sm:px-6">
      <div className="w-full max-w-md mx-auto space-y-6">
        <div className="space-y-2.5 text-center">
          <div className="mx-auto flex justify-center">
            <BrandMark className="w-14 h-14 shadow-sm" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#1F2421]">
            LTPS 系統入口
          </h1>
          <p className="text-sm text-[#5B6660]">
            透過利澤國小帳號中心完成單一登入後，即可存取您的授權校務系統。
          </p>
        </div>

        <div className="bg-white border border-[#E5E1D8] rounded-2xl p-6 space-y-5 shadow-xs">
          {activeError && (
            <div
              role="alert"
              className="flex items-start gap-2 px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg"
            >
              <Lock className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{activeError}</span>
            </div>
          )}

          {isHubLive ? (
            <>
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={submitting || Boolean(pendingGoogleCred)}
                  onClick={handleGoogleSignIn}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold text-[#1F2421] bg-white hover:bg-[#FAF8F4] border border-[#D8D2C5] disabled:opacity-60 rounded-xl transition-colors shadow-xs"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#1F5F52]" aria-hidden="true" />
                  ) : (
                    <GoogleLogoIcon />
                  )}
                  <span>{submitting ? '驗證中...' : '使用 Google 帳號單一登入'}</span>
                </button>

                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1 text-[11px] text-[#5B6660]">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#E9F2EF] text-[#174B3E] border border-[#CBE0D9]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#1F5F52]" />
                    Account Hub：{FIREBASE_ENV_STATUS.hubProjectId}
                  </span>
                  {FIREBASE_ENV_STATUS.portalConfigured && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FAF8F4] text-[#4A5550] border border-[#E5E1D8]">
                      Portal：{FIREBASE_ENV_STATUS.portalProjectId}
                    </span>
                  )}
                </div>
              </div>

              {showPasswordForm ? (
                <form
                  onSubmit={handlePasswordSubmit}
                  className="pt-3 border-t border-slate-100 space-y-3"
                >
                  {pendingGoogleCred && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      請輸入原密碼以將 Google 帳號連結至 <span className="font-mono">{emailInput}</span>。
                    </p>
                  )}
                  <div>
                    <label
                      htmlFor="hub-login-email"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      校務電子郵件
                    </label>
                    <input
                      id="hub-login-email"
                      type="email"
                      required
                      value={emailInput}
                      readOnly={Boolean(pendingGoogleCred)}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="name@tmail.ilc.edu.tw"
                      className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-xl focus:border-blue-700"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="hub-login-password"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      密碼
                    </label>
                    <input
                      id="hub-login-password"
                      type="password"
                      required
                      value={passwordInput}
                      onChange={(e) => setPasswordInput(e.target.value)}
                      className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-xl focus:border-blue-700"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="flex-1 min-h-[42px] px-4 py-2 text-xs font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] disabled:opacity-60 rounded-xl transition-colors"
                    >
                      {pendingGoogleCred ? '驗證並連結 Google' : '以密碼登入'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPasswordForm(false);
                        setPendingGoogleCred(null);
                        setErrorMessage(null);
                      }}
                      className="min-h-[42px] px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                    >
                      取消
                    </button>
                  </div>
                </form>
              ) : (
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => setShowPasswordForm(true)}
                    className="inline-flex items-center gap-1 hover:text-slate-800 transition-colors"
                  >
                    <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>使用密碼登入</span>
                  </button>
                  <a
                    href={sdkConfig.hubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-blue-700 transition-colors"
                  >
                    <span>前往帳號中心</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="flex items-start gap-2.5 px-3.5 py-2.5 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-semibold">目前為本機測試模式（尚未設定 Account Hub SSO 變數）</p>
                  <p className="text-amber-800 leading-relaxed">
                    請於 Cloudflare Builds 補上 <code className="font-mono">VITE_HUB_FIREBASE_*</code>（指向{' '}
                    <code className="font-mono">ltps-account-hub</code>）即可啟用正式 Google 單一登入。
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="login-account-select"
                  className="block text-xs font-medium text-slate-700"
                >
                  選擇測試帳號（離線預覽用）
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
                className="w-full min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] rounded-xl transition-colors"
              >
                以此測試帳號進入
              </button>
            </>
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
