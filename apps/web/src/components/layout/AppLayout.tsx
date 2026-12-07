import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  Dumbbell,
  History,
  Home,
  type LucideIcon,
  Menu,
  Play,
  Timer,
  User,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { Logo } from '@/components/Logo';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAuth } from '@/hooks/auth-context';
import { useActiveSessionBanner } from '@/hooks/useActiveSessionBanner';
import { formatClock } from '@/lib/format';
import { cn } from '@/lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

const NAV: NavItem[] = [
  { to: '/', label: 'Главная', icon: Home },
  { to: '/workout', label: 'Тренировка', icon: Timer },
  { to: '/plans', label: 'Планы', icon: ClipboardList },
  { to: '/calendar', label: 'Календарь', icon: CalendarDays },
  { to: '/history', label: 'История', icon: History },
  { to: '/progress', label: 'Прогресс', icon: BarChart3 },
  { to: '/exercises', label: 'Упражнения', icon: Dumbbell },
  { to: '/profile', label: 'Профиль', icon: User },
];

const MOBILE_TABS = ['/', '/plans', '/workout', '/history'];
const MOBILE_MORE = NAV.filter((item) => !MOBILE_TABS.includes(item.to));

/** Shell: side navigation on desktop, bottom tab bar on phones (SPEC §8). */
export function AppLayout({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const banner = useActiveSessionBanner();
  const [moreOpen, setMoreOpen] = useState(false);
  const showBanner = banner.active && !pathname.startsWith('/workout');

  return (
    <div className="min-h-dvh md:pl-60">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r bg-card/40 px-3 py-5 md:flex">
        <Link to="/" className="px-3">
          <Logo />
        </Link>
        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                  isActive && 'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary',
                )
              }
            >
              <item.icon className="size-5" />
              {item.label}
              {item.to === '/workout' && banner.active && (
                <span className="ml-auto size-2 animate-pulse rounded-full bg-primary" />
              )}
            </NavLink>
          ))}
        </nav>
        {user && (
          <Link
            to="/profile"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-accent"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary">
              {user.displayName.slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{user.displayName}</span>
              <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
            </span>
          </Link>
        )}
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/85 px-4 backdrop-blur md:hidden">
        <Link to="/">
          <Logo className="text-lg" />
        </Link>
        <Link
          to="/profile"
          aria-label="Профиль"
          className="flex size-10 items-center justify-center rounded-full bg-primary/15 font-semibold text-primary"
        >
          {user?.displayName.slice(0, 1).toUpperCase() ?? <User className="size-5" />}
        </Link>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 pt-4 pb-32 md:px-8 md:pt-8 md:pb-12">{children}</main>

      {showBanner && (
        <Link
          to="/workout"
          className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 flex h-12 items-center gap-3 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 md:inset-x-auto md:right-8 md:bottom-6 md:w-80"
        >
          <span className="size-2 animate-pulse rounded-full bg-primary-foreground" />
          <span className="min-w-0 flex-1 truncate">{banner.name}</span>
          <span className="tabular-nums">{formatClock(banner.elapsedSec)}</span>
          <Play className="size-4 fill-current" />
        </Link>
      )}

      {/* Mobile tab bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur md:hidden">
        <div className="grid h-16 grid-cols-5">
          {MOBILE_TABS.map((to) => {
            const item = NAV.find((n) => n.to === to);
            if (!item) return null;
            const center = to === '/workout';
            return (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground',
                    isActive && 'text-primary',
                  )
                }
              >
                {center ? (
                  <span className="relative -mt-5 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/25">
                    <item.icon className="size-6" />
                    {banner.active && (
                      <span className="absolute top-0 right-0 size-3 rounded-full border-2 border-background bg-warning" />
                    )}
                  </span>
                ) : (
                  <item.icon className="size-6" />
                )}
                {item.label}
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground',
              MOBILE_MORE.some((item) => pathname.startsWith(item.to)) && 'text-primary',
            )}
          >
            <Menu className="size-6" />
            Ещё
          </button>
        </div>
      </nav>

      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" aria-describedby={undefined}>
          <SheetHeader>
            <SheetTitle>Разделы</SheetTitle>
          </SheetHeader>
          <div className="grid grid-cols-2 gap-2 px-5 pb-8">
            {MOBILE_MORE.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMoreOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex h-14 items-center gap-3 rounded-xl border bg-card px-4 font-medium',
                    isActive && 'border-primary/50 text-primary',
                  )
                }
              >
                <item.icon className="size-5" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
