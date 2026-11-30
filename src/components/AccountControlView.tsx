import { useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Search, Trash2, UserCheck, UserX, X } from 'lucide-react';
import { ACCOUNT_STATUS_LABELS, ROLE_LABELS } from '../data/defaultPortalData';
import {
  AccountStatus,
  PortalApp,
  PortalUserAccount,
  UserRole,
} from '../types/portal';

interface AccountControlViewProps {
  accounts: PortalUserAccount[];
  apps: PortalApp[];
  currentUserUid: string;
  onSaveAccount: (account: PortalUserAccount, isNew: boolean) => void;
  onToggleAccountStatus: (uid: string) => void;
  onDeleteAccount: (uid: string) => void;
  onToggleRoleAppAccess: (appId: string, role: UserRole) => void;
  onNotify: (message: string) => void;
}

const ALL_ROLES: UserRole[] = ['admin', 'staff', 'finance', 'security'];

const EMPTY_ACCOUNT: Omit<PortalUserAccount, 'uid' | 'lastLoginAt' | 'createdAt'> = {
  name: '',
  email: '',
  department: '',
  role: 'staff',
  status: 'active',
  extraAppIds: [],
};

export function AccountControlView({
  accounts,
  apps,
  currentUserUid,
  onSaveAccount,
  onToggleAccountStatus,
  onDeleteAccount,
  onToggleRoleAppAccess,
  onNotify,
}: AccountControlViewProps) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUid, setEditingUid] = useState<string | null>(null);
  const [formState, setFormState] = useState(EMPTY_ACCOUNT);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDeleteUid, setPendingDeleteUid] = useState<string | null>(null);

  const activeAdminCount = useMemo(
    () => accounts.filter((a) => a.role === 'admin' && a.status === 'active').length,
    [accounts]
  );

  const filteredAccounts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (roleFilter !== 'all' && acc.role !== roleFilter) return false;
      if (!q) return true;
      return (
        acc.name.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.department.toLowerCase().includes(q) ||
        acc.uid.toLowerCase().includes(q)
      );
    });
  }, [accounts, query, roleFilter]);

  const openCreateModal = () => {
    setEditingUid(null);
    setFormState(EMPTY_ACCOUNT);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (acc: PortalUserAccount) => {
    setEditingUid(acc.uid);
    setFormState({
      name: acc.name,
      email: acc.email,
      department: acc.department,
      role: acc.role,
      status: acc.status,
      extraAppIds: [...acc.extraAppIds],
    });
    setFormError(null);
    setModalOpen(true);
  };

  const toggleExtraApp = (appId: string) => {
    setFormState((prev) => ({
      ...prev,
      extraAppIds: prev.extraAppIds.includes(appId)
        ? prev.extraAppIds.filter((id) => id !== appId)
        : [...prev.extraAppIds, appId],
    }));
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanedName = formState.name.trim();
    const cleanedEmail = formState.email.trim().toLowerCase();
    const cleanedDept = formState.department.trim();

    if (!cleanedName || !cleanedEmail || !cleanedEmail.includes('@')) {
      setFormError('請填寫完整姓名與有效的電子郵件信箱。');
      return;
    }

    const emailExists = accounts.some(
      (a) => a.email.toLowerCase() === cleanedEmail && a.uid !== editingUid
    );
    if (emailExists) {
      setFormError(`信箱「${cleanedEmail}」已存在於帳號名冊中。`);
      return;
    }

    const existing = editingUid ? accounts.find((a) => a.uid === editingUid) : null;
    if (
      existing &&
      existing.role === 'admin' &&
      existing.status === 'active' &&
      activeAdminCount <= 1 &&
      (formState.role !== 'admin' || formState.status !== 'active')
    ) {
      setFormError('系統至少需保留一位啟用中的系統管理員帳號。');
      return;
    }

    const nextAccount: PortalUserAccount = existing
      ? {
          ...existing,
          name: cleanedName,
          email: cleanedEmail,
          department: cleanedDept || '未指定單位',
          role: formState.role,
          status: formState.status,
          extraAppIds: formState.extraAppIds,
        }
      : {
          uid: `ltps_usr_${Date.now().toString(36)}`,
          name: cleanedName,
          email: cleanedEmail,
          department: cleanedDept || '未指定單位',
          role: formState.role,
          status: formState.status,
          extraAppIds: formState.extraAppIds,
          lastLoginAt: null,
          createdAt: new Date().toISOString().slice(0, 10),
        };

    onSaveAccount(nextAccount, !existing);
    setModalOpen(false);
    onNotify(existing ? `已更新帳號「${cleanedName}」權限` : `已新增帳號「${cleanedName}」`);
  };

  const countAccessibleApps = (acc: PortalUserAccount) =>
    apps.filter(
      (app) => app.allowedRoles.includes(acc.role) || acc.extraAppIds.includes(app.appId)
    ).length;

  const sortedApps = useMemo(() => [...apps].sort((a, b) => a.order - b.order), [apps]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            帳號與權限控管
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            管理校務帳號啟用狀態、角色分派與個別系統授權例外，並透過權限矩陣控管各角色可見系統。
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>新增帳號</span>
        </button>
      </div>

      <section aria-label="使用者帳號名冊" className="space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setRoleFilter('all')}
              className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                roleFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
              }`}
            >
              全部帳號（<span className="font-mono tabular-nums">{accounts.length}</span>）
            </button>
            {ALL_ROLES.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  roleFilter === role
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
                }`}
              >
                {ROLE_LABELS[role]}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜尋姓名、信箱或單位"
              aria-label="搜尋帳號"
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
            />
          </div>
        </div>

        {/* Mobile stacked cards */}
        <div className="space-y-3 md:hidden">
          {filteredAccounts.map((acc) => {
            const isSelf = acc.uid === currentUserUid;
            const isProtectedAdmin =
              acc.role === 'admin' && acc.status === 'active' && activeAdminCount <= 1;

            return (
              <article
                key={acc.uid}
                className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {acc.name}
                      {isSelf && (
                        <span className="ml-1.5 text-xs font-normal text-blue-700">目前登入</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500 font-mono truncate mt-0.5">{acc.email}</p>
                    <p className="text-xs text-slate-500 mt-1">
                      {acc.department} · {ROLE_LABELS[acc.role]} ·{' '}
                      <span
                        className={
                          acc.status === 'active'
                            ? 'text-emerald-700 font-medium'
                            : 'text-red-700 font-medium'
                        }
                      >
                        {ACCOUNT_STATUS_LABELS[acc.status]}
                      </span>
                    </p>
                  </div>
                  <span className="font-mono text-xs text-slate-500 tabular-nums shrink-0">
                    {countAccessibleApps(acc)} 系統
                  </span>
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums truncate">
                    {acc.lastLoginAt ? `上次登入 ${acc.lastLoginAt}` : '尚未登入'}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(acc)}
                      className="min-h-[40px] px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      編輯
                    </button>
                    {!isSelf && !isProtectedAdmin && (
                      <button
                        type="button"
                        onClick={() => onToggleAccountStatus(acc.uid)}
                        className="min-h-[40px] px-3 text-xs font-medium text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
                      >
                        {acc.status === 'active' ? '停用' : '啟用'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Desktop high-density table */}
        <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">人員與信箱</th>
                  <th className="py-3 px-4">單位與角色</th>
                  <th className="py-3 px-4 text-right">可存取系統</th>
                  <th className="py-3 px-4">狀態</th>
                  <th className="py-3 px-4">最後登入時間</th>
                  <th className="py-3 px-4 text-right">管理</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAccounts.map((acc) => {
                  const isSelf = acc.uid === currentUserUid;
                  const isProtectedAdmin =
                    acc.role === 'admin' && acc.status === 'active' && activeAdminCount <= 1;

                  return (
                    <tr key={acc.uid} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">
                          {acc.name}
                          {isSelf && (
                            <span className="ml-2 text-xs font-medium text-blue-700">
                              目前登入
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-xs text-slate-500">{acc.email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        <span>{acc.department}</span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-medium text-slate-800">{ROLE_LABELS[acc.role]}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                        {countAccessibleApps(acc)} / {apps.length}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                        <span
                          className={
                            acc.status === 'active' ? 'text-emerald-700' : 'text-red-700'
                          }
                        >
                          {ACCOUNT_STATUS_LABELS[acc.status]}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {acc.lastLoginAt ?? '尚未登入'}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {pendingDeleteUid === acc.uid ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteAccount(acc.uid);
                                setPendingDeleteUid(null);
                                onNotify(`已刪除帳號「${acc.name}」`);
                              }}
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md"
                            >
                              確認刪除
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDeleteUid(null)}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-md"
                            >
                              取消
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(acc)}
                              aria-label={`編輯 ${acc.name}`}
                              title="編輯帳號與授權"
                              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            {!isSelf && !isProtectedAdmin && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onToggleAccountStatus(acc.uid)}
                                  aria-label={
                                    acc.status === 'active'
                                      ? `停用 ${acc.name}`
                                      : `啟用 ${acc.name}`
                                  }
                                  title={acc.status === 'active' ? '停用帳號' : '重新啟用'}
                                  className="p-2 text-slate-500 hover:text-amber-700 hover:bg-amber-50 rounded-md transition-colors"
                                >
                                  {acc.status === 'active' ? (
                                    <UserX className="w-4 h-4" />
                                  ) : (
                                    <UserCheck className="w-4 h-4" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteUid(acc.uid)}
                                  aria-label={`刪除 ${acc.name}`}
                                  title="刪除帳號"
                                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Role x App RBAC Matrix */}
      <section aria-label="角色與系統權限矩陣" className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">角色 × 系統權限矩陣</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            勾選即代表該角色於入口儀表板與單一登入流程具備該系統之存取權限，所有變更將同步寫入系統日誌。
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 min-w-[200px]">系統名稱</th>
                  {ALL_ROLES.map((role) => (
                    <th key={role} className="py-3 px-4 text-center whitespace-nowrap">
                      {ROLE_LABELS[role]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {sortedApps.map((app) => (
                  <tr key={app.appId} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{app.name}</p>
                      <p className="font-mono text-xs text-slate-500">{app.appId}</p>
                    </td>
                    {ALL_ROLES.map((role) => {
                      const allowed = app.allowedRoles.includes(role);
                      const isLockedAdminHub = app.appId === 'ltps-account-hub' && role === 'admin';
                      return (
                        <td key={role} className="py-3 px-4 text-center">
                          <label className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={allowed}
                              disabled={isLockedAdminHub}
                              onChange={() => onToggleRoleAppAccess(app.appId, role)}
                              aria-label={`${ROLE_LABELS[role]} 存取 ${app.name}`}
                              className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700 disabled:opacity-50"
                            />
                          </label>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="account-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white">
              <h2 id="account-modal-title" className="text-base font-bold text-slate-900">
                {editingUid ? '編輯帳號與存取權限' : '新增校務帳號'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="關閉視窗"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg"
                >
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    姓名
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="例如：張美玲"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    處室／單位
                  </label>
                  <input
                    type="text"
                    value={formState.department}
                    onChange={(e) => setFormState({ ...formState, department: e.target.value })}
                    placeholder="例如：總務處"
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  校務信箱（SSO 識別帳號）
                </label>
                <input
                  type="email"
                  required
                  value={formState.email}
                  onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                  placeholder="name@ltps.edu.tw"
                  className="w-full h-10 px-3 font-mono text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    角色權限
                  </label>
                  <select
                    value={formState.role}
                    onChange={(e) =>
                      setFormState({ ...formState, role: e.target.value as UserRole })
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                  >
                    {ALL_ROLES.map((role) => (
                      <option key={role} value={role}>
                        {ROLE_LABELS[role]}（{role}）
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    帳號狀態
                  </label>
                  <select
                    value={formState.status}
                    onChange={(e) =>
                      setFormState({ ...formState, status: e.target.value as AccountStatus })
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                  >
                    <option value="active">啟用中</option>
                    <option value="suspended">已停用（禁止登入）</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-2">
                  個人額外授權系統（選填，覆蓋角色預設限制）
                </span>
                <div className="space-y-1.5">
                  {sortedApps.map((app) => {
                    const inheritedByRole = app.allowedRoles.includes(formState.role);
                    const checked = inheritedByRole || formState.extraAppIds.includes(app.appId);
                    return (
                      <label
                        key={app.appId}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-xs rounded-lg border border-slate-200 bg-slate-50/50"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={inheritedByRole}
                            onChange={() => toggleExtraApp(app.appId)}
                            className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                          />
                          <span className="font-medium text-slate-800 truncate">{app.name}</span>
                        </span>
                        <span className="text-slate-400 whitespace-nowrap shrink-0">
                          {inheritedByRole ? '角色已含' : '額外授權'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] rounded-lg"
                >
                  {editingUid ? '儲存變更' : '建立帳號'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
