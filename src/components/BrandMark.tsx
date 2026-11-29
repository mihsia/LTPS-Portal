interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'w-7 h-7' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ltps-mark-bg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E3A8A" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#ltps-mark-bg)" />
      <path
        d="M16 48V28C16 19.163 23.163 12 32 12C40.837 12 48 19.163 48 28V48H40V28C40 23.582 36.418 20 32 20C27.582 20 24 23.582 24 28V48H16Z"
        fill="#FFFFFF"
      />
      <rect x="28" y="29" width="8" height="19" rx="3" fill="#93C5FD" />
      <circle cx="32" cy="23.5" r="3" fill="#FBBF24" />
    </svg>
  );
}
