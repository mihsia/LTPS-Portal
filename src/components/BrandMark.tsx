import { useId } from 'react';

interface BrandMarkProps {
  className?: string;
}

/**
 * 利澤國小校務入口專屬品牌圖示（2B：舵內海天星盤）。
 * 以「利澤靠海 × 校務導航舵輪」為核心意象：
 * 溫潤米白底搭配八向圓頭船舵（正北暖金領航）、舵心收進太平洋海天波紋與立體四向指南星。
 *
 * 外層使用 HTML <span> 套用 rounded-[25%] 與 overflow-hidden，
 * 讓外部傳入的 shadow-sm / shadow-xs 等陰影在 Chrome、Safari 所有頁面皆精準貼合圓角，
 * 徹底避免 <svg> 直接加掛 box-shadow 露出方形四角。
 */
export function BrandMark({ className = 'w-8 h-8' }: BrandMarkProps) {
  const uid = useId().replace(/:/g, '');
  const innerClipId = `ltps-helm-inner-${uid}`;
  const seaGradId = `ltps-helm-sea-${uid}`;

  return (
    <span
      className={`inline-flex rounded-[25%] overflow-hidden ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full block">
        <defs>
          <clipPath id={innerClipId}>
            <circle cx="32" cy="32" r="14.5" />
          </clipPath>
          <linearGradient
            id={seaGradId}
            x1="32"
            y1="33"
            x2="32"
            y2="48"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#14968C" />
            <stop offset="100%" stopColor="#144940" />
          </linearGradient>
        </defs>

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

        {/* 八向圓頭舵柄（正北暖金＋主軸深森綠＋斜軸海青） */}
        <path d="M32 8.5V17" stroke="#E59A23" strokeWidth="3.6" strokeLinecap="round" />
        <circle cx="32" cy="8" r="2.5" fill="#F5B02E" />
        <path
          d="M32 47V55.5M8.5 32H17M47 32H55.5"
          stroke="#1F5F52"
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle cx="32" cy="56" r="2.2" fill="#1F5F52" />
        <circle cx="8" cy="32" r="2.2" fill="#1F5F52" />
        <circle cx="56" cy="32" r="2.2" fill="#1F5F52" />
        <path
          d="M15.4 15.4L21.4 21.4M42.6 42.6L48.6 48.6M48.6 15.4L42.6 21.4M21.4 42.6L15.4 48.6"
          stroke="#0F8B82"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="15" cy="15" r="2" fill="#0F8B82" />
        <circle cx="49" cy="15" r="2" fill="#0F8B82" />
        <circle cx="15" cy="49" r="2" fill="#0F8B82" />
        <circle cx="49" cy="49" r="2" fill="#0F8B82" />

        {/* 舵輪內部：海天雙色＋波紋 */}
        <g clipPath={`url(#${innerClipId})`}>
          <rect x="16" y="16" width="32" height="32" fill="#FFFDF8" />
          <path
            d="M15 34.5C21 32 26.5 32 32 34.5C37.5 37 43 37 49 34.5V49H15V34.5Z"
            fill={`url(#${seaGradId})`}
          />
          <path
            d="M16 40.8C22 38.8 27 38.8 32 40.8C37 42.8 42 42.8 48 40.8"
            stroke="#A7D7C5"
            strokeOpacity="0.55"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>

        {/* 主舵輪深綠厚環 */}
        <circle cx="32" cy="32" r="15.5" stroke="#1F5F52" strokeWidth="4" />

        {/* 舵心立體四向指南星 */}
        <path d="M32 19.5L32 32L28.2 28.2L32 19.5Z" fill="#F5B02E" />
        <path d="M32 19.5L35.8 28.2L32 32V19.5Z" fill="#D97706" />
        <path d="M32 44.5L32 32L35.8 35.8L32 44.5Z" fill="#FAF7F0" />
        <path d="M32 44.5L28.2 35.8L32 32V44.5Z" fill="#A7D7C5" />
        <path d="M19.5 32L32 32L28.2 28.2L19.5 32Z" fill="#1F5F52" />
        <path d="M19.5 32L28.2 35.8L32 32H19.5Z" fill="#FAF7F0" />
        <path d="M44.5 32L32 32L35.8 28.2L44.5 32Z" fill="#1F5F52" />
        <path d="M44.5 32L35.8 35.8L32 32H44.5Z" fill="#FAF7F0" />
        <circle cx="32" cy="32" r="3" fill="#FAF7F0" stroke="#1F5F52" strokeWidth="1.6" />
      </svg>
    </span>
  );
}
