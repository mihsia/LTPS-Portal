import { useMemo, useState } from 'react';
import { History, Search, X } from 'lucide-react';
import {
  CHANGELOG_CATEGORY_LABELS,
  CHANGELOG_ENTRIES,
  CURRENT_PORTAL_DATE,
  CURRENT_PORTAL_VERSION,
  type ChangelogCategory,
} from '../data/changelog';

const CARD_PALETTES = [
  { bg: '#FDF6EC', border: '#EFE3D1' },
  { bg: '#F5F1FA', border: '#E7E0F2' },
  { bg: '#EEF7F4', border: '#DCECE6' },
  { bg: '#FCF1F1', border: '#F2DFDF' },
  { bg: '#F4F6EE', border: '#E3E8D8' },
];

const CATEGORY_TABS: ('ALL' | ChangelogCategory)[] = [
  'ALL',
  'feature',
  'fix',
  'perf',
  'infra',
];

export function ChangelogView() {
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ChangelogCategory>('ALL');
  const [keyword, setKeyword] = useState('');

  const filteredEntries = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return CHANGELOG_ENTRIES.filter((entry) => {
      if (categoryFilter !== 'ALL' && entry.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const inHighlights = entry.highlights.some((item) =>
        item.toLowerCase().includes(q)
      );
      return (
        entry.version.toLowerCase().includes(q) ||
        entry.date.includes(q) ||
        entry.title.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        inHighlights
      );
    });
  }, [categoryFilter, keyword]);

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F5F52]">
          <History className="w-4 h-4" aria-hidden="true" />
          <span>版本演進紀錄</span>
        </div>
        <h1 className="text-2xl sm:text-[28px] font-bold tracking-tight text-[#1F2421]">
          版本日誌
        </h1>
        <p className="text-sm text-[#5B6660]">
          目前系統版本{' '}
          <strong className="font-mono font-bold text-[#1F5F52]">
            {CURRENT_PORTAL_VERSION}
          </strong>{' '}
          · 更新日期{' '}
          <span className="font-mono tabular-nums text-[#4A5550]">
            {CURRENT_PORTAL_DATE}
          </span>{' '}
          · 共收錄{' '}
          <strong className="font-mono font-semibold text-[#1F2421] tabular-nums">
            {CHANGELOG_ENTRIES.length}
          </strong>{' '}
          筆由新到舊版本紀錄
        </p>
      </header>

      {/* 類別篩選與關鍵字搜尋工具列 */}
      <div className="bg-white border border-[#E5E1D8] rounded-2xl p-3 sm:px-4 sm:py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="版本日誌類別篩選"
          className="flex items-center gap-1 overflow-x-auto pb-0.5 lg:pb-0"
        >
          {CATEGORY_TABS.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1F5F52] text-white shadow-xs'
                    : 'text-[#5B6660] hover:bg-[#FAF8F4] hover:text-[#1F2421]'
                }`}
              >
                {cat === 'ALL' ? '全部紀錄' : CHANGELOG_CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search
            className="w-4 h-4 text-[#8E9893] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="搜尋版本號、功能或關鍵字"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜尋版本號、功能或關鍵字..."
            className="w-full h-9 pl-9 pr-8 text-xs sm:text-sm text-[#1F2421] placeholder:text-[#8E9893] bg-[#FAF8F4] border border-[#E5E1D8] rounded-xl focus:bg-white focus:border-[#1F5F52] focus:outline-none transition-colors"
          />
          {keyword && (
            <button
              type="button"
              onClick={() => setKeyword('')}
              aria-label="清除搜尋關鍵字"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#74807A] hover:text-[#1F2421]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 版本演進卡片列表 */}
      {filteredEntries.length === 0 ? (
        <div className="bg-white border border-[#E5E1D8] rounded-2xl py-14 px-6 text-center space-y-2.5">
          <p className="text-sm font-medium text-[#5B6660]">
            找不到符合「{keyword || (categoryFilter === 'ALL' ? '' : CHANGELOG_CATEGORY_LABELS[categoryFilter])}」的版本日誌紀錄
          </p>
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('ALL');
              setKeyword('');
            }}
            className="px-3.5 py-1.5 text-xs font-semibold text-[#1F5F52] bg-[#E9F2EF] hover:bg-[#D9EAE4] rounded-lg transition-colors"
          >
            顯示全部紀錄
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEntries.map((entry, index) => {
            const palette = CARD_PALETTES[index % CARD_PALETTES.length];
            const isLatest =
              entry.version === CURRENT_PORTAL_VERSION &&
              categoryFilter === 'ALL' &&
              !keyword.trim();

            return (
              <article
                key={entry.version}
                className="rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row gap-4 sm:gap-6 transition-shadow hover:shadow-[0_4px_16px_rgba(31,36,33,0.05)]"
                style={{
                  backgroundColor: palette.bg,
                  borderColor: palette.border,
                }}
              >
                {/* 左側版本號與類別徽章欄 */}
                <div className="flex sm:flex-col items-center sm:items-stretch gap-2 sm:w-[92px] shrink-0">
                  <span className="inline-flex items-center justify-center px-3 py-1.5 rounded-full bg-[#1F5F52] text-white font-mono text-xs font-bold tracking-tight">
                    {entry.version}
                  </span>
                  <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-full bg-white/90 border border-black/8 text-[11px] font-semibold text-[#4A5550]">
                    {CHANGELOG_CATEGORY_LABELS[entry.category]}
                  </span>
                </div>

                {/* 右側版本內容欄 */}
                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7670]">
                    <span className="font-mono tabular-nums">{entry.date}</span>
                    {isLatest && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#DCECE6] text-[#174B3E] text-[11px] font-semibold">
                        最新版本
                      </span>
                    )}
                  </div>

                  <h2 className="text-base sm:text-[17px] font-bold text-[#1F2421] leading-snug">
                    {entry.title}
                  </h2>

                  <p className="text-sm text-[#4A5550] leading-relaxed">
                    {entry.summary}
                  </p>

                  {entry.highlights.length > 0 && (
                    <ul className="pt-1 space-y-2 text-[13.5px] text-[#303934] leading-relaxed list-disc pl-5 marker:text-[#1F5F52]">
                      {entry.highlights.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
