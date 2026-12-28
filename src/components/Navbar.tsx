import { Menu, Moon, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { AtlasPage, MemberProfile } from '../types/atlas';
import { AtlasBrandLockup } from './StarLogo';

interface NavbarProps {
  activePage: AtlasPage;
  onNavigate: (page: AtlasPage) => void;
  onOpenSignIn: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  profile: MemberProfile | null;
}

const NAV_ITEMS: Array<{ id: AtlasPage; label: string }> = [
  { id: 'discover', label: 'Discover' },
  { id: 'chat', label: 'Live Chat' },
  { id: 'organizations', label: 'Organizations' },
  { id: 'opportunities', label: 'Opportunities' },
  { id: 'collaborate', label: 'Collaborate' },
  { id: 'events', label: 'Events' },
  { id: 'network', label: 'STAR Network' },
];

export function Navbar({
  activePage,
  onNavigate,
  onOpenSignIn,
  isDark,
  onToggleTheme,
  profile,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: AtlasPage) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-black/[0.06] bg-[#F4F3EF]/82 backdrop-blur-md transition-colors duration-200 dark:border-white/[0.08] dark:bg-[#070A0F]/82">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-5 sm:px-8">
        {/* Brand: Official STAR Logo + ATLAS by STAR */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex shrink-0 items-center whitespace-nowrap transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8]"
          aria-label="ATLAS by STAR home"
        >
          <AtlasBrandLockup />
        </button>

        {/* Primary Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-5 xl:flex xl:gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative whitespace-nowrap shrink-0 py-1 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D4ED8] ${
                  active
                    ? 'text-[#0B0E14] dark:text-white'
                    : 'text-[#0B0E14]/62 hover:text-[#0B0E14] dark:text-[#F4F3EF]/62 dark:hover:text-white'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#001C55] dark:bg-[#60A5FA]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Compact Actions */}
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-[#0B0E14]/70 transition-colors hover:border-black/25 hover:text-[#0B0E14] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] dark:border-white/15 dark:text-[#F4F3EF]/75 dark:hover:border-white/30 dark:hover:text-white"
            aria-label={isDark ? 'Switch to light canvas' : 'Switch to dark canvas'}
            title={isDark ? 'Light canvas' : 'Dark canvas'}
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => (profile ? handleNav('profile') : onOpenSignIn())}
            className="hidden h-9 shrink-0 items-center whitespace-nowrap rounded-full border border-black/14 px-4 text-[13px] font-medium text-[#0B0E14] transition-colors hover:border-black/35 hover:bg-black/[0.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:inline-flex dark:border-white/18 dark:text-[#F4F3EF] dark:hover:border-white/38 dark:hover:bg-white/[0.06]"
          >
            {profile ? profile.name.split(' ')[0] : 'Sign In'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 text-[#0B0E14] transition-colors hover:bg-black/[0.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] xl:hidden dark:border-white/15 dark:text-[#F4F3EF] dark:hover:bg-white/[0.06]"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive Drawer */}
      {mobileOpen && (
        <div className="border-t border-black/[0.07] bg-[#F4F3EF]/98 px-5 py-4 backdrop-blur-lg xl:hidden dark:border-white/[0.08] dark:bg-[#070A0F]/98">
          <nav aria-label="Mobile navigation" className="grid grid-cols-1 gap-1">
            {NAV_ITEMS.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#001C55]/8 text-[#001C55] dark:bg-[#60A5FA]/15 dark:text-[#60A5FA]'
                      : 'text-[#0B0E14]/80 hover:bg-black/[0.04] dark:text-[#F4F3EF]/80 dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <span className="font-mono text-[11px]">Active</span>}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                if (profile) {
                  handleNav('profile');
                } else {
                  onOpenSignIn();
                }
              }}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-full bg-[#0B0E14] px-5 text-sm font-medium text-[#F4F3EF] dark:bg-[#F4F3EF] dark:text-[#0B0E14]"
            >
              {profile ? `Profile (${profile.name})` : 'Sign In'}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
