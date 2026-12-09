import React, { useState } from 'react';
import {
  Archive,
  Award,
  BookOpen,
  Check,
  Clock,
  Compass,
  Disc3,
  Feather,
  FolderHeart,
  GitFork,
  Home,
  Library,
  Link2,
  Lock,
  Mail,
  Menu,
  MessageCircleHeart,
  Search,
  Settings,
  Sparkles,
  Stars,
  Users,
  X,
} from 'lucide-react';

export type NavSection =
  | 'home'
  | 'books'
  | 'readingroom'
  | 'diary'
  | 'quotes'
  | 'keepsakes'
  | 'collections'
  | 'connections'
  | 'radio'
  | 'search'
  | 'jar'
  | 'letters'
  | 'details'
  | 'timemachine'
  | 'contributions'
  | 'constellations'
  | 'map'
  | 'family'
  | 'ceremony'
  | 'stickers'
  | 'settings';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  pendingContributionsCount: number;
  familyTreeEnabled?: boolean;
  saveStatus: 'saved' | 'saving' | 'error';
  lastSavedAt: string;
}

interface NavItemDef {
  id: NavSection;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  pendingContributionsCount,
  familyTreeEnabled = true,
  saveStatus,
  lastSavedAt,
}) => {
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const groups: Array<{ heading: string; items: NavItemDef[] }> = [
    {
      heading: 'Journals',
      items: [
        { id: 'home', label: 'Home', Icon: Home },
        { id: 'books', label: 'My Books', Icon: BookOpen },
        { id: 'readingroom', label: 'Reading Room', Icon: Library },
        { id: 'diary', label: 'Secret Diary', Icon: Lock },
        {
          id: 'contributions',
          label: 'Contributions',
          Icon: Users,
          badge: pendingContributionsCount > 0 ? pendingContributionsCount : undefined,
        },
      ],
    },
    {
      heading: 'Keepsake Chest',
      items: [
        { id: 'radio', label: 'Everpages Radio', Icon: Disc3 },
        { id: 'quotes', label: 'Things People Said', Icon: MessageCircleHeart },
        { id: 'keepsakes', label: 'Keepsake Drawer', Icon: Archive },
        { id: 'collections', label: 'Collections', Icon: FolderHeart },
        { id: 'jar', label: 'Memory Jar', Icon: Sparkles },
        { id: 'letters', label: 'Future Letters', Icon: Mail },
        { id: 'details', label: 'Little Details', Icon: Feather },
        { id: 'timemachine', label: 'Time Machine', Icon: Clock },
        { id: 'ceremony', label: 'Yearbook', Icon: Award },
      ],
    },
    {
      heading: 'Memory Worlds',
      items: [
        { id: 'connections', label: 'Connections', Icon: Link2 },
        { id: 'constellations', label: 'Constellation', Icon: Stars },
        { id: 'map', label: 'Memory Map', Icon: Compass },
        ...(familyTreeEnabled ? [{ id: 'family' as const, label: 'Family Tree', Icon: GitFork }] : []),
      ],
    },
    {
      heading: 'Studio',
      items: [
        { id: 'search', label: 'Search Everything', Icon: Search },
        { id: 'stickers', label: 'Sticker Library', Icon: Sparkles },
        { id: 'settings', label: 'Settings', Icon: Settings },
      ],
    },
  ];

  const allItems = groups.flatMap((g) => g.items);
  const mobilePrimary: NavItemDef[] = [
    { id: 'home', label: 'Home', Icon: Home },
    { id: 'books', label: 'Books', Icon: BookOpen },
    { id: 'quotes', label: 'Quotes', Icon: MessageCircleHeart },
    { id: 'keepsakes', label: 'Drawer', Icon: Archive },
  ];

  const formattedTime = (() => {
    try {
      return new Date(lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return 'just now';
    }
  })();

  return (
    <>
      {/* Desktop & Tablet Left Linen Binder Rail */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 bg-[#EEDCC5]/88 paper-fiber-overlay border-r border-[#633F34]/20 min-h-screen justify-between px-4 py-5 no-print shadow-[inset_-1px_0_0_rgba(255,255,255,0.4)]">
        <div className="overflow-y-auto pr-1">
          {/* Embossed Crest & Brand */}
          <button
            onClick={() => onSelectSection('home')}
            className="text-left group w-full mb-5 pb-4 border-b border-[#633F34]/15 focus-visible:outline-2 focus-visible:outline-[#5B0435] rounded-lg px-1.5 pt-1 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="relative w-9 h-9 rounded-lg bg-[#5B0435] text-[#FBF4EC] flex items-center justify-center shadow-[0_3px_8px_rgba(91,4,53,0.28)] border border-[#EDA062]/45 shrink-0">
                <span className="font-serif-display text-base font-semibold tracking-tight text-[#EDA062]">
                  Ep
                </span>
                <span
                  aria-hidden="true"
                  className="absolute inset-0.5 rounded-[5px] border border-[#EDA062]/25 pointer-events-none"
                />
              </div>
              <div className="min-w-0">
                <span className="font-serif-display text-2xl font-semibold tracking-tight text-[#5B0435] block leading-none">
                  Everpages
                </span>
                <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-[#A4524C] font-medium mt-1">
                  <Library className="w-2.5 h-2.5" />
                  <span>Memory Studio</span>
                </span>
              </div>
            </div>
            <p className="font-handwritten text-[17px] text-[#633F34] mt-2 leading-snug">
              A little place for all the pieces of your life.
            </p>
          </button>

          {/* Primary Nav Groups */}
          <nav className="space-y-4" aria-label="Primary navigation">
            {groups.map((group, groupIdx) => (
              <div
                key={group.heading}
                className={`space-y-0.5 ${
                  groupIdx > 0 ? 'pt-3 border-t border-[#633F34]/12' : ''
                }`}
              >
                <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A4524C]">
                  {group.heading}
                </div>
                {group.items.map(({ id, label, Icon, badge }) => {
                  const active = activeSection === id;
                  return (
                    <button
                      key={id}
                      onClick={() => onSelectSection(id)}
                      className={`relative w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#5B0435] text-[#FBF4EC] shadow-[0_4px_12px_rgba(91,4,53,0.24)]'
                          : 'text-[#633F34] hover:bg-[#FBF4EC]/78 hover:text-[#5B0435]'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#EDA062]"
                        />
                      )}
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active ? 'text-[#EDA062]' : 'text-[#A4524C]'
                          }`}
                        />
                        <span>{label}</span>
                      </span>
                      {badge !== undefined && (
                        <span
                          className={`text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded ${
                            active
                              ? 'bg-[#EDA062] text-[#5B0435]'
                              : 'bg-[#A4524C] text-[#FBF4EC]'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Save Status Footer */}
        <div className="pt-3.5 mt-4 border-t border-[#633F34]/18 text-xs text-[#633F34] px-1">
          <div className="flex items-center gap-1.5 font-medium text-[#5B0435]">
            <Check className="w-3.5 h-3.5 text-[#A4524C] shrink-0" />
            <span>
              {saveStatus === 'saving'
                ? 'Saving locally...'
                : saveStatus === 'error'
                  ? 'Storage limit reached'
                  : 'Saved on device'}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[#633F34]/80 tabular-nums">
            Last saved {formattedTime}
          </p>
        </div>
      </aside>

      {/* Mobile Bottom Navigation + Drawer */}
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#F7ECDF]/95 backdrop-blur-md border-t border-[#633F34]/20 flex items-center justify-around px-1 py-1.5 no-print shadow-[0_-4px_16px_rgba(99,63,52,0.08)]"
        aria-label="Mobile navigation"
      >
        {mobilePrimary.map(({ id, label, Icon }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              onClick={() => {
                onSelectSection(id);
                setMobileMoreOpen(false);
              }}
              className={`relative flex flex-col items-center justify-center px-2 py-1 rounded-lg text-[11px] font-medium transition-colors min-w-[54px] cursor-pointer ${
                active ? 'text-[#FBF4EC] bg-[#5B0435] shadow-xs' : 'text-[#633F34]'
              }`}
            >
              <Icon className={`w-4 h-4 mb-0.5 ${active ? 'text-[#EDA062]' : 'text-[#A4524C]'}`} />
              <span className="truncate max-w-[60px]">{label}</span>
            </button>
          );
        })}
        <button
          onClick={() => setMobileMoreOpen((v) => !v)}
          className={`relative flex flex-col items-center justify-center px-2 py-1 rounded-lg text-[11px] font-medium transition-colors min-w-[54px] cursor-pointer ${
            mobileMoreOpen ? 'text-[#FBF4EC] bg-[#5B0435]' : 'text-[#633F34]'
          }`}
        >
          <Menu className="w-4 h-4 mb-0.5" />
          <span>Explore</span>
          {pendingContributionsCount > 0 && (
            <span className="absolute top-0.5 right-1.5 w-4 h-4 rounded-full bg-[#A4524C] text-[#FBF4EC] text-[10px] flex items-center justify-center tabular-nums">
              {pendingContributionsCount}
            </span>
          )}
        </button>
      </nav>

      {mobileMoreOpen && (
        <div
          onClick={() => setMobileMoreOpen(false)}
          className="md:hidden fixed inset-0 z-50 bg-[#5B0435]/42 backdrop-blur-[2px] flex items-end no-print"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full stationery-card border-t border-[#633F34]/25 rounded-t-2xl p-5 max-h-[75vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-[#633F34]/15">
              <span className="font-serif-display text-lg font-semibold text-[#5B0435]">
                Everpages Rooms
              </span>
              <button
                onClick={() => setMobileMoreOpen(false)}
                className="p-1 rounded-lg text-[#633F34] hover:text-[#5B0435] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {allItems.map(({ id, label, Icon, badge }) => (
                <button
                  key={id}
                  onClick={() => {
                    onSelectSection(id);
                    setMobileMoreOpen(false);
                  }}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium border cursor-pointer ${
                    activeSection === id
                      ? 'bg-[#5B0435] text-[#FBF4EC] border-[#5B0435]'
                      : 'bg-[#F3E2CE]/80 text-[#633F34] border-[#633F34]/18 hover:border-[#A4524C]/40'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        activeSection === id ? 'text-[#EDA062]' : 'text-[#A4524C]'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </span>
                  {badge !== undefined && (
                    <span className="px-1.5 py-0.5 rounded bg-[#EDA062] text-[#5B0435] text-[10px] font-semibold tabular-nums">
                      {badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
