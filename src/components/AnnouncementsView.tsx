import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { PortalAnnouncement } from '../types/portal';

interface AnnouncementsViewProps {
  announcements: PortalAnnouncement[];
  onAddAnnouncement: (notice: PortalAnnouncement) => void;
  onToggleAnnouncement: (id: string) => void;
  onDeleteAnnouncement: (id: string) => void;
  onNotify: (message: string) => void;
}

export function AnnouncementsView({
  announcements,
  onAddAnnouncement,
  onToggleAnnouncement,
  onDeleteAnnouncement,
  onNotify,
}: AnnouncementsViewProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [severity, setSeverity] = useState<'info' | 'warning'>('info');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || !content.trim()) return;

    onAddAnnouncement({
      id: `notice-${Date.now()}`,
      title: title.trim(),
      content: content.trim(),
      severity,
      active: true,
      createdAt: new Date().toISOString().slice(0, 10),
    });

    setTitle('');
    setContent('');
    setSeverity('info');
    onNotify('已發布新系統公告');
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">公告管理</h1>
        <p className="mt-1 text-sm text-slate-500">
          發布系統維護通知或新應用上線訊息，啟用中的公告將自動顯示於應用總覽頂部。
        </p>
      </div>

      <section
        aria-label="新增公告"
        className="bg-white border border-slate-200 rounded-xl p-6"
      >
        <h2 className="text-sm font-semibold text-slate-900 mb-4">新增入口公告</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="notice-title"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                公告標題
              </label>
              <input
                id="notice-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：財務預算系統例行維護通知"
                className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="notice-severity"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                提示層級
              </label>
              <select
                id="notice-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as 'info' | 'warning')}
                className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
              >
                <option value="info">一般公告</option>
                <option value="warning">維護提醒</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="notice-content"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              公告內容
            </label>
            <textarea
              id="notice-content"
              rows={2}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="輸入簡明扼要的說明或維護時段。"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>發布公告</span>
            </button>
          </div>
        </form>
      </section>

      <section aria-label="公告列表" className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {announcements.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">目前尚未建立任何公告</p>
            <p className="mt-1 text-xs text-slate-500">使用上方表單即可發布入口通知。</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {announcements.map((notice) => (
              <li
                key={notice.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
                    <h3 className="text-sm font-semibold text-slate-900">{notice.title}</h3>
                    <span className="text-xs text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span
                      className={`text-xs font-medium ${
                        notice.severity === 'warning' ? 'text-amber-700' : 'text-slate-500'
                      }`}
                    >
                      {notice.severity === 'warning' ? '維護提醒' : '一般公告'}
                    </span>
                    <span className="text-xs text-slate-400" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {notice.createdAt}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{notice.content}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleAnnouncement(notice.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      notice.active
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {notice.active ? '顯示中' : '已停用'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteAnnouncement(notice.id);
                      onNotify(`已刪除公告「${notice.title}」`);
                    }}
                    aria-label={`刪除公告 ${notice.title}`}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
