import { useMemo, useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { AUDIT_CATEGORY_LABELS, ROLE_LABELS } from '../data/defaultPortalData';
import { AuditLogCategory, AuditLogEntry } from '../types/portal';

interface AuditLogViewProps {
  logs: AuditLogEntry[];
  onClearLogs: () => void;
  onNotify: (message: string) => void;
}

const CATEGORIES: AuditLogCategory[] = ['auth', 'app', 'account', 'announcement', 'sso'];

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function AuditLogView({ logs, onClearLogs, onNotify }: AuditLogViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | AuditLogCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.action.toLowerCase().includes(q) ||
        entry.actorName.toLowerCase().includes(q) ||
        entry.actorEmail.toLowerCase().includes(q) ||
        entry.target.toLowerCase().includes(q) ||
        entry.detail.toLowerCase().includes(q)
      );
    });
  }, [logs, categoryFilter, searchQuery]);

  const handleExportCsv = () => {
    const header = ['時間', '分類', '事件', '操作者', '信箱', '角色', '目標', '結果', '說明'];
    const rows = filteredLogs.map((l) => [
      l.timestamp,
      AUDIT_CATEGORY_LABELS[l.category],
      l.action,
      l.actorName,
      l.actorEmail,
      ROLE_LABELS[l.actorRole],
      l.target,
      l.outcome === 'success' ? '成功' : l.outcome === 'blocked' ? '封鎖' : '警告',
      l.detail,
    ]);
    const csv =
      '\uFEFF' + [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ltps-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    onNotify(`已匯出 ${filteredLogs.length} 筆系統日誌（CSV）`);
  };

  const getOutcomeLabel = (outcome: AuditLogEntry['outcome']) => {
    if (outcome === 'blocked') return { text: '已封鎖', cls: 'text-red-700' };
    if (outcome === 'warning') return { text: '異常警示', cls: 'text-amber-700' };
    return { text: '成功', cls: 'text-emerald-700' };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">系統日誌</h1>
          <p className="mt-1 text-sm text-slate-500">
            即時稽核帳號登入、開啟子系統、權限異動與設定變更，共留存{' '}
            <span className="font-mono tabular-nums text-slate-700">{logs.length}</span> 筆紀錄。
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLogs.length === 0}
            className="inline-flex min-h-[40px] items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>匯出 CSV</span>
          </button>

          {confirmClear ? (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearLogs();
                  setConfirmClear(false);
                  onNotify('已清除本機系統日誌');
                }}
                className="min-h-[40px] px-3 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg whitespace-nowrap"
              >
                確認清除
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="min-h-[40px] px-3 py-2 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap"
              >
                取消
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              disabled={logs.length === 0}
              className="inline-flex min-h-[40px] items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:text-red-700 hover:border-red-200 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>清除紀錄</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              categoryFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
            }`}
          >
            全部事件
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
              }`}
            >
              {AUDIT_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜尋操作者、事件或目標代碼"
            aria-label="搜尋系統日誌"
            className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
          />
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-900">沒有符合條件的日誌紀錄</p>
          <p className="mt-1 text-xs text-slate-500">
            調整分類篩選或進行任何系統操作後，新紀錄將會自動顯示於此。
          </p>
        </div>
      ) : (
        <>
          {/* Mobile stacked timeline */}
          <div className="space-y-3 md:hidden">
            {filteredLogs.map((entry) => {
              const outcome = getOutcomeLabel(entry.outcome);
              return (
                <article
                  key={entry.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{entry.action}</p>
                    <span className={`text-xs font-medium shrink-0 ${outcome.cls}`}>
                      {outcome.text}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {AUDIT_CATEGORY_LABELS[entry.category]} · {entry.actorName}（
                    {ROLE_LABELS[entry.actorRole]}）·{' '}
                    <span className="font-mono">{entry.target}</span>
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">{entry.detail}</p>
                  <p className="font-mono text-[11px] text-slate-400 tabular-nums pt-1">
                    {entry.timestamp}
                  </p>
                </article>
              );
            })}
          </div>

          {/* Desktop high-density audit table */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-4 whitespace-nowrap">時間</th>
                    <th className="py-3 px-4 whitespace-nowrap">分類與事件</th>
                    <th className="py-3 px-4 whitespace-nowrap">操作者</th>
                    <th className="py-3 px-4 whitespace-nowrap">目標資源</th>
                    <th className="py-3 px-4">詳細說明</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">結果</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredLogs.map((entry) => {
                    const outcome = getOutcomeLabel(entry.outcome);
                    return (
                      <tr key={entry.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                          {entry.timestamp}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="font-semibold text-slate-900 text-xs">{entry.action}</p>
                          <p className="text-xs text-slate-500">
                            {AUDIT_CATEGORY_LABELS[entry.category]}
                          </p>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <p className="text-xs font-medium text-slate-900">{entry.actorName}</p>
                          <p className="text-xs text-slate-500">
                            {ROLE_LABELS[entry.actorRole]} ·{' '}
                            <span className="font-mono">{entry.actorEmail}</span>
                          </p>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {entry.target}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 max-w-md">
                          {entry.detail}
                        </td>
                        <td className="py-3 px-4 text-right text-xs font-medium whitespace-nowrap">
                          <span className={outcome.cls}>{outcome.text}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
