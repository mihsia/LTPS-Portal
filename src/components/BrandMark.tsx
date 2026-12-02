interface BrandMarkProps {
  className?: string;
}

/**
 * 方案 D：溫潤米白底＋四色校務格（森林綠、暖琥珀、湖水青、沉穩湛藍）。
 * 在 <svg> 本身套用 rounded-[25%] 與 overflow-hidden，確保外部加掛 shadow 時
 * 陰影精準貼合圓角輪廓，不再露出方形外框四角。
 */
export function BrandMark({ className = 'w-8 h-8' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={`rounded-[25%] overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="16" fill="#FAF7F0" />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        stroke="#DDD6C7"
        strokeWidth="2"
      />
      <rect x="13" y="13" width="17" height="17" rx="5" fill="#1F5F52" />
      <rect x="34" y="13" width="17" height="17" rx="5" fill="#E59A23" />
      <rect x="13" y="34" width="17" height="17" rx="5" fill="#0F8B82" />
      <rect x="34" y="34" width="17" height="17" rx="5" fill="#2563EB" />
    </svg>
  );
}
