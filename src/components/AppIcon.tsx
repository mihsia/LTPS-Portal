import { useState } from 'react';
import {
  BarChart3,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Layers,
  ShieldCheck,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { AppColorTheme, AppIconKey, PortalApp } from '../types/portal';

interface AppIconProps {
  icon: AppIconKey;
  className?: string;
}

export const APP_ICON_OPTIONS: { key: AppIconKey; label: string }[] = [
  { key: 'shield', label: '權限安全' },
  { key: 'clipboard', label: '巡檢表單' },
  { key: 'wallet', label: '財務預算' },
  { key: 'bar-chart', label: '統計儀表' },
  { key: 'building', label: '校舍總務' },
  { key: 'calendar', label: '行事曆程' },
  { key: 'file-text', label: '公文文件' },
  { key: 'users', label: '人事名冊' },
  { key: 'wrench', label: '修繕維護' },
  { key: 'layers', label: '綜合應用' },
];

export interface AppColorThemeSpec {
  key: AppColorTheme;
  label: string;
  gradient: string;
  shadow: string;
  swatch: string;
}

export const APP_COLOR_THEMES: AppColorThemeSpec[] = [
  {
    key: 'forest',
    label: '森林深綠',
    gradient: 'linear-gradient(155deg, #256E5F 0%, #154239 100%)',
    shadow: '0 8px 18px -6px rgba(21, 66, 57, 0.42)',
    swatch: '#1F5F52',
  },
  {
    key: 'amber',
    label: '暖金琥珀',
    gradient: 'linear-gradient(155deg, #E59A23 0%, #B45309 100%)',
    shadow: '0 8px 18px -6px rgba(180, 83, 9, 0.38)',
    swatch: '#D97706',
  },
  {
    key: 'teal',
    label: '湖水青綠',
    gradient: 'linear-gradient(155deg, #14968C 0%, #0E605B 100%)',
    shadow: '0 8px 18px -6px rgba(14, 96, 91, 0.4)',
    swatch: '#0F766E',
  },
  {
    key: 'cobalt',
    label: '沉穩湛藍',
    gradient: 'linear-gradient(155deg, #3B82F6 0%, #1D4ED8 100%)',
    shadow: '0 8px 18px -6px rgba(29, 78, 216, 0.38)',
    swatch: '#2563EB',
  },
  {
    key: 'indigo',
    label: '夜幕靛紫',
    gradient: 'linear-gradient(155deg, #6366F1 0%, #4338CA 100%)',
    shadow: '0 8px 18px -6px rgba(67, 56, 202, 0.38)',
    swatch: '#4F46E5',
  },
  {
    key: 'emerald',
    label: '青翠草綠',
    gradient: 'linear-gradient(155deg, #22A06B 0%, #14734C 100%)',
    shadow: '0 8px 18px -6px rgba(20, 115, 76, 0.38)',
    swatch: '#16A34A',
  },
  {
    key: 'orange',
    label: '暖陽橘紅',
    gradient: 'linear-gradient(155deg, #F97316 0%, #C2410C 100%)',
    shadow: '0 8px 18px -6px rgba(194, 65, 12, 0.38)',
    swatch: '#EA580C',
  },
  {
    key: 'rose',
    label: '珊瑚玫瑰',
    gradient: 'linear-gradient(155deg, #F43F5E 0%, #BE123C 100%)',
    shadow: '0 8px 18px -6px rgba(190, 18, 60, 0.38)',
    swatch: '#E11D48',
  },
  {
    key: 'plum',
    label: '典雅紫梅',
    gradient: 'linear-gradient(155deg, #9333EA 0%, #6B21A8 100%)',
    shadow: '0 8px 18px -6px rgba(107, 33, 168, 0.38)',
    swatch: '#7E22CE',
  },
  {
    key: 'slate',
    label: '石墨深灰',
    gradient: 'linear-gradient(155deg, #475569 0%, #1E293B 100%)',
    shadow: '0 8px 18px -6px rgba(30, 41, 59, 0.38)',
    swatch: '#334155',
  },
];

const THEME_MAP: Record<AppColorTheme, AppColorThemeSpec> = Object.fromEntries(
  APP_COLOR_THEMES.map((t) => [t.key, t])
) as Record<AppColorTheme, AppColorThemeSpec>;

const DEFAULT_THEME_BY_APP_ID: Record<string, AppColorTheme> = {
  'ltps-account-hub': 'forest',
  patrol: 'teal',
  'campus-patrol': 'teal',
  finance: 'amber',
  'ltps-finance-budget': 'amber',
  board: 'cobalt',
};

const DEFAULT_THEME_BY_ICON: Record<AppIconKey, AppColorTheme> = {
  shield: 'forest',
  clipboard: 'teal',
  wallet: 'amber',
  'bar-chart': 'cobalt',
  building: 'orange',
  calendar: 'rose',
  'file-text': 'indigo',
  users: 'plum',
  wrench: 'slate',
  layers: 'emerald',
};

export function resolveAppColorTheme(
  app: Pick<PortalApp, 'appId' | 'icon' | 'colorTheme'>
): AppColorTheme {
  if (app.colorTheme && THEME_MAP[app.colorTheme]) {
    return app.colorTheme;
  }
  return (
    DEFAULT_THEME_BY_APP_ID[app.appId] ||
    DEFAULT_THEME_BY_ICON[app.icon] ||
    'forest'
  );
}

/**
 * 計算啟動器圖示下方的精簡高識別名稱：
 * 優先使用明確設定的 shortName，若無則自動移除重複的「利澤國小」校名前綴，
 * 避免多個校務系統全部截斷成「利澤國小...」而難以辨識。
 */
export function resolveAppShortName(
  app: Pick<PortalApp, 'name' | 'shortName'>
): string {
  if (app.shortName && app.shortName.trim()) {
    return app.shortName.trim();
  }
  const cleaned = app.name
    .trim()
    .replace(/^宜蘭縣(?:五結鄉)?利澤國小/, '')
    .replace(/^利澤國小/, '')
    .trim();
  return cleaned || app.name.trim();
}

export function AppIcon({ icon, className = 'w-5 h-5' }: AppIconProps) {
  switch (icon) {
    case 'shield':
      return <ShieldCheck className={className} aria-hidden="true" />;
    case 'clipboard':
      return <ClipboardCheck className={className} aria-hidden="true" />;
    case 'wallet':
      return <Wallet className={className} aria-hidden="true" />;
    case 'building':
      return <Building2 className={className} aria-hidden="true" />;
    case 'calendar':
      return <CalendarDays className={className} aria-hidden="true" />;
    case 'file-text':
      return <FileText className={className} aria-hidden="true" />;
    case 'users':
      return <Users className={className} aria-hidden="true" />;
    case 'wrench':
      return <Wrench className={className} aria-hidden="true" />;
    case 'bar-chart':
      return <BarChart3 className={className} aria-hidden="true" />;
    case 'layers':
    default:
      return <Layers className={className} aria-hidden="true" />;
  }
}

/**
 * 針對核心校務系統提供高辨識度專屬向量徽章（與既有 PWA 圖示視覺一致），
 * 其餘系統則搭配精選漸層與高對比圖示呈現。
 */
function BrandEmblem({
  appId,
  icon,
  iconClass,
}: {
  appId: string;
  icon: AppIconKey;
  iconClass: string;
}) {
  if (appId === 'ltps-account-hub') {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={iconClass} aria-hidden="true">
        <path
          d="M12 2.5L20 5.8V11.4C20 16.6 16.6 20.6 12 22C7.4 20.6 4 16.6 4 11.4V5.8L12 2.5Z"
          stroke="#F5F3EE"
          strokeWidth="1.9"
          strokeLinejoin="round"
          fill="rgba(245,243,238,0.16)"
        />
        <circle cx="12" cy="10" r="2.3" fill="#F5F3EE" />
        <path
          d="M8.3 16.3C9 14.1 10.3 13.1 12 13.1C13.7 13.1 15 14.1 15.7 16.3"
          stroke="#F5F3EE"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (appId === 'finance' || appId === 'ltps-finance-budget') {
    return (
      <svg viewBox="0 0 36 36" fill="none" className={iconClass} aria-hidden="true">
        <circle cx="18" cy="18" r="13.5" fill="rgba(255,255,255,0.18)" stroke="rgba(255,255,255,0.65)" strokeWidth="1.5" />
        <text
          x="18"
          y="22.8"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="13.5"
          fontWeight="800"
          fontFamily="Plus Jakarta Sans, Noto Sans TC, sans-serif"
          letterSpacing="-0.5"
        >
          LZ
        </text>
      </svg>
    );
  }

  return <AppIcon icon={icon} className={iconClass} />;
}

interface AppSquircleBadgeProps {
  app: Pick<PortalApp, 'appId' | 'icon' | 'colorTheme' | 'iconUrl' | 'name'>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', { box: string; icon: string }> = {
  sm: { box: 'w-9 h-9 rounded-[10px]', icon: 'w-4.5 h-4.5' },
  md: { box: 'w-11 h-11 rounded-[13px]', icon: 'w-5.5 h-5.5' },
  lg: { box: 'w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-[20px]', icon: 'w-8 h-8 sm:w-9 sm:h-9' },
};

export function AppSquircleBadge({
  app,
  size = 'lg',
  className = '',
}: AppSquircleBadgeProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const themeKey = resolveAppColorTheme(app);
  const spec = THEME_MAP[themeKey];
  const dims = SIZE_CLASSES[size];

  if (app.iconUrl && !imgFailed) {
    return (
      <div
        className={`${dims.box} relative overflow-hidden shrink-0 bg-white ring-1 ring-black/8 ${className}`}
        style={{ boxShadow: spec.shadow }}
      >
        <img
          src={app.iconUrl}
          alt={app.name}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${dims.box} relative overflow-hidden shrink-0 flex items-center justify-center text-white select-none ${className}`}
      style={{
        background: spec.gradient,
        boxShadow: `${spec.shadow}, inset 0 1px 1px rgba(255,255,255,0.32), inset 0 -1px 2px rgba(0,0,0,0.16)`,
      }}
    >
      {/* 柔和頂部光澤，營造原生 App 圖示立體層次 */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/18 to-transparent"
      />
      <span className="relative z-10 flex items-center justify-center">
        <BrandEmblem appId={app.appId} icon={app.icon} iconClass={dims.icon} />
      </span>
    </div>
  );
}
