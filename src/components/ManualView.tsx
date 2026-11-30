import { useMemo, useState, type FormEvent } from 'react';
import { ChevronDown, Plus, Search, Trash2, X } from 'lucide-react';
import { MANUAL_CHAPTER_LABELS } from '../data/defaultPortalData';
import { ManualArticle } from '../types/portal';
import { PWAInstallButton } from './PWAInstallButton';

interface ManualViewProps {
  articles: ManualArticle[];
  isAdmin: boolean;
  onAddArticle: (article: ManualArticle) => void;
  onDeleteArticle: (id: string) => void;
  onNotify: (message: string) => void;
}

const CHAPTER_ORDER: ManualArticle['chapter'][] = ['general', 'pwa', 'admin', 'sdk'];

const FAQ_ITEMS = [
  {
    q: '為什麼我在應用總覽看不到某個校務系統？',
    a: '系統清單會依據您的帳號角色與個別授權動態過濾。若因職務需要存取特定系統，請聯繫資訊組管理員於「帳號權限控管」勾選授權。',
  },
  {
    q: '點選開啟子系統後，還需要重新輸入密碼嗎？',
    a: '不需要。所有接入 @ltps/account-sdk 的系統皆透過帳號與權限中心（ltps-account-hub）進行跨專案單一登入，只要工作階段未逾期即可直接進入。',
  },
  {
    q: '手機網路不穩時，已安裝的 PWA 入口還能打開嗎？',
    a: '可以。PWA Service Worker 會快取入口介面與靜態資源，離線時仍可開啟入口查閱操作手冊與系統清單，待恢復連線後即可直接啟動子系統。',
  },
];

export function ManualView({
  articles,
  isAdmin,
  onAddArticle,
  onDeleteArticle,
  onNotify,
}: ManualViewProps) {
  const [activeChapter, setActiveChapter] = useState<'all' | ManualArticle['chapter']>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [createOpen, setCreateOpen] = useState(false);

  const [newChapter, setNewChapter] = useState<ManualArticle['chapter']>('general');
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newStepsRaw, setNewStepsRaw] = useState('');

  const visibleChapters = isAdmin
    ? CHAPTER_ORDER
    : (['general', 'pwa'] as ManualArticle['chapter'][]);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((art) => {
      if (!isAdmin && (art.chapter === 'admin' || art.chapter === 'sdk')) {
        return false;
      }
      if (activeChapter !== 'all' && art.chapter !== activeChapter) {
        return false;
      }
      if (!q) return true;
      return (
        art.title.toLowerCase().includes(q) ||
        art.summary.toLowerCase().includes(q) ||
        art.steps.some((step) => step.toLowerCase().includes(q))
      );
    });
  }, [articles, isAdmin, activeChapter, searchQuery]);

  const handleCreateSubmit = (event: FormEvent) => {
    event.preventDefault();
    const steps = newStepsRaw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (!newTitle.trim() || steps.length === 0) return;

    onAddArticle({
      id: `manual-custom-${Date.now()}`,
      chapter: newChapter,
      title: newTitle.trim(),
      summary: newSummary.trim() || '校內自訂作業流程說明。',
      steps,
      updatedAt: new Date().toISOString().slice(0, 10),
      isCustom: true,
    });

    setNewTitle('');
    setNewSummary('');
    setNewStepsRaw('');
    setCreateOpen(false);
    onNotify('已新增操作手冊條目');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">操作手冊</h1>
          <p className="mt-1 text-sm text-slate-500">
            查閱單一登入使用說明、PWA 手機與電腦安裝教學{isAdmin ? '，以及系統管理與 SDK 串接流程' : ''}。
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜尋手冊關鍵字"
              aria-label="搜尋操作手冊"
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
            />
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>新增條目</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Chapter filter rail */}
        <aside className="lg:col-span-3 lg:sticky lg:top-20">
          <nav
            aria-label="手冊章節目錄"
            className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0"
          >
            <button
              type="button"
              onClick={() => setActiveChapter('all')}
              className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg text-left transition-colors whitespace-nowrap shrink-0 ${
                activeChapter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
              }`}
            >
              全部章節
            </button>
            {visibleChapters.map((chapter) => (
              <button
                key={chapter}
                type="button"
                onClick={() => setActiveChapter(chapter)}
                className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg text-left transition-colors whitespace-nowrap shrink-0 ${
                  activeChapter === chapter
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-600 border border-slate-200 hover:text-slate-900'
                }`}
              >
                {MANUAL_CHAPTER_LABELS[chapter]}
              </button>
            ))}
          </nav>
        </aside>

        {/* Main manual content */}
        <div className="lg:col-span-9 space-y-6">
          {filteredArticles.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl px-6 py-12 text-center">
              <p className="text-sm font-semibold text-slate-900">找不到相關手冊內容</p>
              <p className="mt-1 text-xs text-slate-500">請改用其他關鍵字或切換回全部章節。</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredArticles.map((article, index) => (
                <article
                  key={article.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-slate-500">
                        {MANUAL_CHAPTER_LABELS[article.chapter]}
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono tabular-nums">更新 {article.updatedAt}</span>
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-slate-900">
                        {String(index + 1).padStart(2, '0')}. {article.title}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600 leading-relaxed max-w-[68ch]">
                        {article.summary}
                      </p>
                    </div>

                    {isAdmin && article.isCustom && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteArticle(article.id);
                          onNotify(`已刪除手冊條目「${article.title}」`);
                        }}
                        aria-label={`刪除 ${article.title}`}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <ol className="space-y-2.5 pt-2 border-t border-slate-100">
                    {article.steps.map((step, stepIdx) => (
                      <li
                        key={stepIdx}
                        className="flex items-start gap-3 text-sm text-slate-700 leading-relaxed max-w-[68ch]"
                      >
                        <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums mt-0.5 shrink-0">
                          {stepIdx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>

                  {article.chapter === 'pwa' && (
                    <div className="pt-2">
                      <PWAInstallButton
                        variant="inline"
                        onInstalled={() => onNotify('已安裝 LTPS 系統入口應用程式')}
                      />
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          {/* FAQ Section */}
          <section aria-label="常見問題" className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-bold text-slate-900">常見問題</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full min-h-[52px] px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 transition-colors"
                    >
                      <span className="text-sm font-semibold text-slate-900">{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-150 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed max-w-[68ch]">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-create-title"
        >
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 id="manual-create-title" className="text-base font-bold text-slate-900">
                新增手冊條目
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="關閉視窗"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">所屬章節</label>
                <select
                  value={newChapter}
                  onChange={(e) => setNewChapter(e.target.value as ManualArticle['chapter'])}
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                >
                  {CHAPTER_ORDER.map((ch) => (
                    <option key={ch} value={ch}>
                      {MANUAL_CHAPTER_LABELS[ch]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">標題</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="例如：忘記密碼與帳號解鎖流程"
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">摘要說明</label>
                <input
                  type="text"
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="一句話說明此條目適用情境"
                  className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  操作步驟（每行一個步驟）
                </label>
                <textarea
                  rows={5}
                  required
                  value={newStepsRaw}
                  onChange={(e) => setNewStepsRaw(e.target.value)}
                  placeholder={'先聯繫資訊組確認帳號狀態。\n由管理員於帳號權限控管頁面重新啟用。'}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:border-blue-700"
                />
              </div>
              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="min-h-[40px] px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#1F5F52] hover:bg-[#174B3E] rounded-lg"
                >
                  儲存條目
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
