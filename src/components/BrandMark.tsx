interface BrandMarkProps {
  className?: string;
}

/**
 * 方案 D：溫潤米白底＋四色校務格（森林綠、暖琥珀、湖水青、沉穩湛藍），
 * 與深色校務子系統形成高辨識明暗反差，直覺象徵統一應用啟動器。
 */
export function BrandMark({ className = 'w-8 h-8' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#FAF7F0" />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="14.5"
        stroke="#DDD6C7"
        strokeWidth="3"
      />
      <rect x="13" y="13" width="17" height="17" rx="5" fill="#1F5F52" />
      <rect x="34" y="13" width="17" height="17" rx="5" fill="#E59A23" />
      <rect x="13" y="34" width="17" height="17" rx="5" fill="#0F8B82" />
      <rect x="34" y="34" width="17" height="17" rx="5" fill="#2563EB" />
    </svg>
  );
}
