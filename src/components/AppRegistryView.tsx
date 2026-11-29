import { useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Download,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DEFAULT_CATEGORIES,
  ROLE_LABELS,
  STATUS_LABELS,
} from '../data/defaultPortalData';
import { isSafeHttpUrl } from '../services/ltpsAuth';
import { AppIconKey, AppStatus, PortalApp, UserRole } from '../types/portal';
import { APP_ICON_OPTIONS, AppIcon } from './AppIcon';

interface AppRegistryViewProps {
  apps: PortalApp[];
  onSaveApp: (app: PortalApp, originalAppId?: string) => void;
  onDeleteApp: (appId: string) => void;
  onImportApps: (apps: PortalApp[]) => void;
  onNotify: (message: string) => void;
  openCreateModalSignal: number;
}

const ALL_ROLES: UserRole[] = ['admin', 'staff', 'finance', 'security'];

const EMPTY_FORM: Omit<PortalApp, 'updatedAt'> = {
  appId: '',
  name: '',
  description: '',
  url: 'https://',
  category: '教務行政',
  platform: 'Cloudflare Workers',
  firebaseProjectId: '',
  status: 'active',
  allowedRoles: ['admin', 'staff'],
  icon: 'layers',
  order: 10,
};

export function AppRegistryView({
  apps,
  onSaveApp,
  onDeleteApp,
  onImportApps,
  onNotify,
  openCreateModalSignal,
}: AppRegistryViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingOriginalId, setEditingOriginalId] = useState<string | null>(null);
  const [formState, setFormState] = useState<Omit<PortalApp, 'updatedAt'>>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importJson, setImportJson] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [lastSignal, setLastSignal] = useState(openCreateModalSignal);

  if (openCreateModalSignal !== lastSignal) {
    setLastSignal(openCreateModalSignal);
    setEditingOriginalId(null);
    setFormState({
      ...EMPTY_FORM,
      order: apps.length + 1,
    });
    setFormError(null);
    setModalOpen(true);
  }

  const openCreateModal = () => {
    setEditingOriginalId(null);
    setFormState({
      ...EMPTY_FORM,
      order: apps.length + 1,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (app: PortalApp) => {
    setEditingOriginalId(app.appId);
    setFormState({
      appId: app.appId,
      name: app.name,
      description: app.description,
      url: app.url,
      category: app.category,
      platform: app.platform,
      firebaseProjectId: app.firebaseProjectId,
      status: app.status,
      allowedRoles: [...app.allowedRoles],
      icon: app.icon,
      order: app.order,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const toggleRole = (role: UserRole) => {
    setFormState((prev) => {
      const exists = prev.allowedRoles.includes(role);
      const nextRoles = exists
        ? prev.allowedRoles.filter((r) => r !== role)
        : [...prev.allowedRoles, role];
      return { ...prev, allowedRoles: nextRoles };
    });
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleanedAppId = formState.appId.trim();
    const cleanedName = formState.name.trim();
    const cleanedUrl = formState.url.trim();
    const cleanedProjectId = formState.firebaseProjectId.trim();

    if (!/^[a-z0-9][a-z0-9-_]{1,48}$/.test(cleanedAppId)) {
      setFormError('系統代碼（appId）需為 2–49 字元的小寫英數字、連字號或底線。');
      return;
    }

    const duplicate = apps.some(
      (item) => item.appId === cleanedAppId && item.appId !== editingOriginalId
    );
    if (duplicate) {
      setFormError(`系統代碼「${cleanedAppId}」已存在，請使用不同代碼。`);
      return;
    }

    if (!cleanedName) {
      setFormError('請輸入系統顯示名稱。');
      return;
    }

    if (!isSafeHttpUrl(cleanedUrl)) {
      setFormError('請輸入有效的系統網址（必須以 https:// 或 http:// 開頭）。');
      return;
    }

    if (formState.allowedRoles.length === 0) {
      setFormError('請至少勾選一個可存取角色。');
      return;
    }

    onSaveApp(
      {
        ...formState,
        appId: cleanedAppId,
        name: cleanedName,
        url: cleanedUrl,
        firebaseProjectId: cleanedProjectId || cleanedAppId,
        description: formState.description.trim(),
        category: formState.category.trim() || '其他應用',
        updatedAt: new Date().toISOString().slice(0, 10),
      },
      editingOriginalId ?? undefined
    );

    setModalOpen(false);
    onNotify(editingOriginalId ? `已更新系統「${cleanedName}」` : `已註冊新系統「${cleanedName}」`);
  };

  const handleExportJson = () => {
    const payload = JSON.stringify({ version: 1, apps }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ltps-app-registry-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify('已匯出系統註冊表 JSON 檔案');
  };

  const handleImportSubmit = () => {
    setImportError(null);
    try {
      const parsed = JSON.parse(importJson);
      const rawList: unknown[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.apps)
          ? parsed.apps
          : [];

      if (rawList.length === 0) {
        setImportError('JSON 內容需為系統陣列或包含 apps 陣列的物件。');
        return;
      }

      const validApps: PortalApp[] = [];
      for (let i = 0; i < rawList.length; i += 1) {
        const entry = rawList[i] as Record<string, unknown>;
        const appId = typeof entry.appId === 'string' ? entry.appId.trim() : '';
        const name = typeof entry.name === 'string' ? entry.name.trim() : '';
        const url = typeof entry.url === 'string' ? entry.url.trim() : '';
        if (!appId || !name || !isSafeHttpUrl(url)) continue;

        const roles = Array.isArray(entry.allowedRoles)
          ? entry.allowedRoles.filter((r): r is UserRole =>
              typeof r === 'string' && ALL_ROLES.includes(r as UserRole)
            )
          : (['admin'] as UserRole[]);

        validApps.push({
          appId,
          name,
          description: typeof entry.description === 'string' ? entry.description : '',
          url,
          category: typeof entry.category === 'string' ? entry.category : '其他應用',
          platform:
            entry.platform === 'Cloudflare Workers' ||
            entry.platform === 'Firebase Hosting' ||
            entry.platform === 'Cloud Run'
              ? entry.platform
              : '其他平台',
          firebaseProjectId:
            typeof entry.firebaseProjectId === 'string' ? entry.firebaseProjectId : appId,
          status:
            entry.status === 'maintenance' || entry.status === 'beta' ? entry.status : 'active',
          allowedRoles: roles.length > 0 ? roles : ['admin'],
          icon:
            typeof entry.icon === 'string' &&
            APP_ICON_OPTIONS.some((o) => o.key === entry.icon)
              ? (entry.icon as AppIconKey)
              : 'layers',
          order: typeof entry.order === 'number' ? entry.order : i + 1,
          updatedAt:
            typeof entry.updatedAt === 'string'
              ? entry.updatedAt
              : new Date().toISOString().slice(0, 10),
        });
      }

      if (validApps.length === 0) {
        setImportError('沒有找到包含有效 appId、name 與 https:// 網址的項目。');
        return;
      }

      onImportApps(validApps);
      setImportOpen(false);
      setImportJson('');
      onNotify(`已成功匯入 ${validApps.length} 筆系統設定`);
    } catch {
      setImportError('JSON 格式解析失敗，請檢查語法是否正確。');
    }
  };

  const sortedApps = [...apps].sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">系統註冊表</h1>
          <p className="mt-1 text-sm text-slate-500">
            集中管理所有接入 @ltps/account-sdk 的應用程式代碼、目標 Firebase 專案與可存取角色。
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setImportError(null);
              setImportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>匯入 JSON</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>匯出 JSON</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>註冊新系統</span>
          </button>
        </div>
      </div>

      {/* Mobile card list */}
      <div className="space-y-3 md:hidden">
        {sortedApps.map((app) => (
          <article
            key={app.appId}
            className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <AppIcon icon={app.icon} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{app.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5 truncate">
                    <span className="font-mono">{app.appId}</span> · {app.category}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5 font-mono truncate">
                    Firebase: {app.firebaseProjectId}
                  </p>
                </div>
              </div>
              <span
                className={`text-xs font-medium shrink-0 ${
                  app.status === 'active'
                    ? 'text-emerald-700'
                    : app.status === 'maintenance'
                      ? 'text-amber-700'
                      : 'text-slate-600'
                }`}
              >
                {STATUS_LABELS[app.status]}
              </span>
            </div>

            <p className="text-xs text-slate-500">
              角色：{app.allowedRoles.map((r) => ROLE_LABELS[r]).join(' · ')}
            </p>

            <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
              <a
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1 text-xs font-medium text-blue-700"
              >
                <span>開啟網址</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditModal(app)}
                  className="min-h-[40px] px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  編輯
                </button>
                {pendingDeleteId === app.appId ? (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteApp(app.appId);
                      setPendingDeleteId(null);
                      onNotify(`已移除系統「${app.name}」`);
                    }}
                    className="min-h-[40px] px-3 text-xs font-semibold text-white bg-red-600 rounded-lg"
                  >
                    確認移除
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setPendingDeleteId(app.appId)}
                    className="min-h-[40px] px-3 text-xs font-medium text-red-700 border border-red-200 rounded-lg"
                  >
                    移除
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Desktop high-density table */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">順序</th>
                <th className="py-3 px-4">系統與代碼（appId）</th>
                <th className="py-3 px-4">Firebase 專案 ID</th>
                <th className="py-3 px-4">授權角色</th>
                <th className="py-3 px-4">狀態</th>
                <th className="py-3 px-4 text-right">管理</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {sortedApps.map((app) => (
                <tr key={app.appId} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-400 tabular-nums">
                    {String(app.order).padStart(2, '0')}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3 min-w-[220px]">
                      <div className="w-8 h-8 rounded-md bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <AppIcon icon={app.icon} className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-900 truncate">{app.name}</span>
                          <a
                            href={app.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`在新分頁開啟 ${app.name}`}
                            className="text-slate-400 hover:text-blue-700 transition-colors"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        </div>
                        <p className="text-xs text-slate-500 truncate">
                          <span className="font-mono">{app.appId}</span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{app.category}</span>
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {app.firebaseProjectId}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {app.allowedRoles.map((r) => ROLE_LABELS[r]).join(' · ')}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-medium whitespace-nowrap">
                    <span
                      className={
                        app.status === 'active'
                          ? 'text-emerald-700'
                          : app.status === 'maintenance'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                      }
                    >
                      {STATUS_LABELS[app.status]}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    {pendingDeleteId === app.appId ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteApp(app.appId);
                            setPendingDeleteId(null);
                            onNotify(`已移除系統「${app.name}」`);
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors"
                        >
                          確認移除
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                        >
                          取消
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(app)}
                          aria-label={`編輯 ${app.name}`}
                          className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(app.appId)}
                          aria-label={`移除 ${app.name}`}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="app-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 sticky top-0 bg-white">
              <h2 id="app-modal-title" className="text-base font-bold text-slate-900">
                {editingOriginalId ? '編輯已註冊系統' : '註冊新系統'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="關閉視窗"
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-md"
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
                    系統代碼（appId）
                  </label>
                  <input
                    type="text"
                    required
                    value={formState.appId}
                    onChange={(e) => setFormState({ ...formState, appId: e.target.value })}
                    placeholder="例如：campus-repair"
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    目標 Firebase 專案 ID
                  </label>
                  <input
                    type="text"
                    value={formState.firebaseProjectId}
                    onChange={(e) =>
                      setFormState({ ...formState, firebaseProjectId: e.target.value })
                    }
                    placeholder="例如：ltps-campus-repair"
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  系統顯示名稱
                </label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="例如：校園報修管理系統"
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  系統入口網址（URL）
                </label>
                <input
                  type="url"
                  required
                  value={formState.url}
                  onChange={(e) => setFormState({ ...formState, url: e.target.value })}
                  placeholder="https://example.mihsia.workers.dev"
                  className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    業務分類
                  </label>
                  <select
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                  >
                    {DEFAULT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    託管平台
                  </label>
                  <select
                    value={formState.platform}
                    onChange={(e) =>
                      setFormState({
                        ...formState,
                        platform: e.target.value as PortalApp['platform'],
                      })
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                  >
                    <option value="Cloudflare Workers">Cloudflare Workers</option>
                    <option value="Firebase Hosting">Firebase Hosting</option>
                    <option value="Cloud Run">Cloud Run</option>
                    <option value="其他平台">其他平台</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    運作狀態
                  </label>
                  <select
                    value={formState.status}
                    onChange={(e) =>
                      setFormState({ ...formState, status: e.target.value as AppStatus })
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                  >
                    <option value="active">正常運作</option>
                    <option value="maintenance">維護中</option>
                    <option value="beta">測試中</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    圖示樣式
                  </label>
                  <select
                    value={formState.icon}
                    onChange={(e) =>
                      setFormState({ ...formState, icon: e.target.value as AppIconKey })
                    }
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                  >
                    {APP_ICON_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    顯示排序（數字越小越前）
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={formState.order}
                    onChange={(e) =>
                      setFormState({ ...formState, order: Number(e.target.value) || 1 })
                    }
                    className="w-full h-10 px-3 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 mb-2">
                  允許檢視與登入的角色
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ALL_ROLES.map((role) => {
                    const checked = formState.allowedRoles.includes(role);
                    return (
                      <label
                        key={role}
                        className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border cursor-pointer transition-colors ${
                          checked
                            ? 'border-blue-700 bg-blue-50/70 text-blue-900'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRole(role)}
                          className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                        />
                        <span>{ROLE_LABELS[role]}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  系統用途簡介
                </label>
                <textarea
                  rows={2}
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  placeholder="簡述系統功能，方便使用者快速辨識用途。"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
                >
                  {editingOriginalId ? '儲存變更' : '完成註冊'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {importOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 id="import-modal-title" className="text-base font-bold text-slate-900">
                匯入系統註冊表 JSON
              </h2>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                aria-label="關閉視窗"
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-500">
                貼上符合 <span className="font-mono">{'{ "apps": [...] }'}</span> 結構的 JSON，即可批次同步至入口註冊表。
              </p>
              {importError && (
                <div
                  role="alert"
                  className="px-3.5 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg"
                >
                  {importError}
                </div>
              )}
              <textarea
                rows={9}
                value={importJson}
                onChange={(e) => setImportJson(e.target.value)}
                placeholder='{ "apps": [ { "appId": "...", "name": "...", "url": "https://..." } ] }'
                className="w-full p-3 font-mono text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-blue-700"
              />
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleImportSubmit}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  匯入並套用
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
