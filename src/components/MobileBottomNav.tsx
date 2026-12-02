import {
  Activity,
  BookOpen,
  History,
  LayoutGrid,
  LogOut,
  Menu,
  Users,
} from 'lucide-react';
import { PortalNavSection } from '../types/portal';

interface MobileBottomNavProps {
  activeSection: PortalNavSection;
  isAdmin: boolean;
  onSelectSection: (section: PortalNavSection) => void;
  onOpenDrawer: () => void;
  onSignOut: () => void;
}

export function MobileBottomNav({
  activeSection,
  isAdmin,
  onSelectSection,
  onOpenDrawer,
  onSignOut,
}: MobileBottomNavProps) {
  const items: {
    id: PortalNavSection | 'menu' | 'logout';
    label: string;
    icon: typeof LayoutGrid;
  }[] = isAdmin
    ? [
        { id: 'launcher', label: '應用', icon: LayoutGrid },
        { id: 'dashboard', label: '總覽', icon: Activity },
        { id: 'accounts', label: '權限', icon: Users },
        { id: 'manual', label: '手冊', icon: BookOpen },
        { id: 'menu', label: '更多', icon: Menu },
      ]
    : [
        { id: 'launcher', label: '啟動器', icon: LayoutGrid },
        { id: 'manual', label: '手冊', icon: BookOpen },
        { id: 'changelog', label: '版本日誌', icon: History },
        { id: 'logout', label: '登出', icon: LogOut },
      ];

  return (
    <nav
      aria-label="行動版底部導覽"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5E1D8] pb-[env(safe-area-inset-bottom)]"
    >
      <div
        className={`grid h-14 items-center ${
          items.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
        }`}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.id !== 'menu' && item.id !== 'logout' && activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'menu') {
                  onOpenDrawer();
                } else if (item.id === 'logout') {
                  onSignOut();
                } else {
                  onSelectSection(item.id);
                }
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                isActive ? 'text-[#1F5F52] font-semibold' : 'text-[#74807A] hover:text-[#1F2421]'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-medium leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
