import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Keyboard,
  LayoutDashboard,
  Settings,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { LevelInfo, NavView } from '../types';

interface SidebarProps {
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  levelInfo: LevelInfo;
  playerName: string;
}

const NAV_ITEMS: { id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'practice', label: 'Practice Arena', icon: Keyboard },
  { id: 'challenge', label: 'Challenge Mode', icon: Trophy },
  { id: 'progress', label: 'Progress & Statistics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  levelInfo,
  playerName,
}: SidebarProps) {
  const content = (isMobile: boolean) => {
    const isCollapsed = !isMobile && collapsed;

    return (
      <div className="app-sidebar h-full flex flex-col bg-[#060a18]/92 backdrop-blur-xl border-r border-slate-800/75 select-none">
        {/* Brand Header */}
        <div
          className={`h-[72px] flex items-center shrink-0 border-b border-slate-800/65 ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-5'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onSelectView('dashboard');
              if (isMobile) onCloseMobile();
            }}
            className="flex items-center gap-3 cursor-pointer group min-w-0"
            title="TYPE RUSH"
          >
            <div className="w-9 h-9 rounded-xl btn-primary-glow flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 text-white fill-white/90" />
            </div>
            {!isCollapsed && (
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-50 whitespace-nowrap truncate">
                TYPE <span className="text-sky-400">RUSH</span>
              </span>
            )}
          </button>

          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className={`flex-1 py-5 space-y-1.5 overflow-y-auto ${isCollapsed ? 'px-2.5' : 'px-3.5'}`}>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  if (isMobile) onCloseMobile();
                }}
                title={isCollapsed ? item.label : undefined}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer whitespace-nowrap ${
                  isCollapsed ? 'justify-center h-11 px-0' : 'px-3.5 py-2.5'
                } ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600/28 to-sky-500/18 text-slate-50 border border-violet-400/35 shadow-[0_0_24px_-10px_rgba(139,92,246,0.65)]'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent'
                }`}
              >
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-sky-300' : 'text-slate-400'
                  }`}
                />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Bottom Player Summary + Collapse Button */}
        <div className="p-3.5 border-t border-slate-800/65 space-y-3 shrink-0">
          {!isCollapsed && (
            <div className="px-2.5 py-2.5 rounded-xl bg-slate-900/55 border border-slate-800/75 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-100 truncate">{playerName}</span>
                <span className="font-mono tabular-nums text-violet-300 shrink-0">
                  LV {levelInfo.level}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full progress-glow transition-all duration-300"
                  style={{ width: `${Math.max(levelInfo.currentXpInLevel > 0 ? 4 : 0, levelInfo.progressPercent)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                <span className="truncate">{levelInfo.title}</span>
                <span className="shrink-0">{levelInfo.progressPercent}%</span>
              </div>
            </div>
          )}

          {!isMobile && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className={`w-full flex items-center gap-2 rounded-xl py-2 text-xs font-medium text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 transition-colors cursor-pointer ${
                isCollapsed ? 'justify-center px-0' : 'justify-center px-3'
              }`}
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <>
                  <ChevronLeft className="w-4 h-4" />
                  <span>Collapse</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:block sticky top-0 h-screen shrink-0 transition-[width] duration-200 ease-out z-30 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        {content(false)}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[264px] max-w-[82vw] h-full z-10 shadow-2xl">
            {content(true)}
          </aside>
        </div>
      )}
    </>
  );
}
