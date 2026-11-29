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
import { AppIconKey } from '../types/portal';

interface AppIconProps {
  icon: AppIconKey;
  className?: string;
}

export const APP_ICON_OPTIONS: { key: AppIconKey; label: string }[] = [
  { key: 'shield', label: '權限安全' },
  { key: 'clipboard', label: '巡檢表單' },
  { key: 'wallet', label: '財務預算' },
  { key: 'building', label: '校舍總務' },
  { key: 'calendar', label: '行事曆程' },
  { key: 'file-text', label: '公文文件' },
  { key: 'users', label: '人事名冊' },
  { key: 'layers', label: '綜合應用' },
  { key: 'wrench', label: '修繕維護' },
  { key: 'bar-chart', label: '統計報表' },
];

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
