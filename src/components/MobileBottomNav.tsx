import { Eye, FileEdit, LayoutGrid, Palette } from 'lucide-react';
import { MobileWorkspaceTab } from '../types/editor';

interface MobileBottomNavProps {
  activeTab: MobileWorkspaceTab;
  moreOpen: boolean;
  onSelectTab: (tab: MobileWorkspaceTab) => void;
  onOpenMore: () => void;
}

export function MobileBottomNav({
  activeTab,
  moreOpen,
  onSelectTab,
  onOpenMore,
}: MobileBottomNavProps) {
  const tabs: Array<{ id: MobileWorkspaceTab; label: string; icon: typeof FileEdit }> = [
    { id: 'editor', label: '写作', icon: FileEdit },
    { id: 'preview', label: '预览', icon: Eye },
    { id: 'style', label: '样式', icon: Palette },
  ];

  return (
    <nav
      aria-label="移动端主导航"
      data-testid="mobile-bottom-nav"
      className="md:hidden shrink-0 bg-white/95 backdrop-blur-md border-t border-zinc-200/90 pb-safe z-30"
    >
      <div role="tablist" className="grid grid-cols-4 h-14 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = !moreOpen && activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`mobile-tab-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600 ${
                active ? 'text-[#07C160] font-semibold' : 'text-zinc-500 active:text-zinc-900'
              }`}
            >
              <Icon className="w-[20px] h-[20px]" strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
              <span className="text-[11px] leading-none tracking-tight">{tab.label}</span>
            </button>
          );
        })}

        <button
          type="button"
          data-testid="mobile-tab-more"
          aria-expanded={moreOpen}
          aria-haspopup="dialog"
          onClick={onOpenMore}
          className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600 ${
            moreOpen ? 'text-[#07C160] font-semibold' : 'text-zinc-500 active:text-zinc-900'
          }`}
        >
          <LayoutGrid className="w-[20px] h-[20px]" strokeWidth={moreOpen ? 2.2 : 1.8} aria-hidden="true" />
          <span className="text-[11px] leading-none tracking-tight">工具</span>
        </button>
      </div>
    </nav>
  );
}
