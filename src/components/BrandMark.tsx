interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-8 h-8' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ltps-mark-bg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1F5F52" />
          <stop offset="100%" stopColor="#154239" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#ltps-mark-bg)" />
      {/* 統一入口拱門造型，呼應校務家族森林深綠與暖金點綴 */}
      <path
        d="M16 48V28C16 19.163 23.163 12 32 12C40.837 12 48 19.163 48 28V48H40V28C40 23.582 36.418 20 32 20C27.582 20 24 23.582 24 28V48H16Z"
        fill="#F5F3EE"
      />
      <rect x="28" y="29" width="8" height="19" rx="3" fill="#A7D7C5" />
      <circle cx="32" cy="23.5" r="3.2" fill="#E9B949" />
    </svg>
  );
}
