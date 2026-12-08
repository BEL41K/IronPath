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
    <div className="min-h-dvh md:pl-64">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border/70 bg-card px-4 py-6 md:flex">
        <Link to="/" className="px-3">
          <Logo />
        </Link>
        <nav className="mt-8 flex flex-1 flex-col gap-1.5">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex h-12 items-center gap-3.5 rounded-2xl px-4 text-base font-semibold text-foreground/70 transition-colors hover:bg-accent hover:text-foreground',
                  isActive && 'bg-tint-orange text-primary hover:bg-tint-orange hover:text-primary',
                )
              }
            >
              <item.icon className="size-6" strokeWidth={2.1} />
              {item.label}
              {item.to === '/workout' && banner.active && (
                <span className="ml-auto size-2.5 animate-pulse rounded-full bg-primary" />
              )}
            </NavLink>
          ))}
        </nav>
        {showBanner && (
          <Link
            to="/workout"
            className="mb-3 flex items-center gap-3 rounded-2xl bg-foreground p-3 text-background transition-opacity hover:opacity-90"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Play className="size-4 fill-current" />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-bold">{banner.name}</span>
              <span className="block font-display text-sm font-bold tabular-nums opacity-75">
                Идёт · {formatClock(banner.elapsedSec)}
              </span>
            </span>
          </Link>
        )}
        {user && (
          <Link
            to="/profile"
            className="flex items-center gap-3 rounded-2xl bg-muted/60 px-3 py-2.5 hover:bg-accent"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary font-display text-lg font-extrabold text-primary-foreground">
              {user.displayName.slice(0, 1).toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block truncate font-medium">{user.displayName}</span>
              <span className="block truncate text-sm text-muted-foreground">{user.email}</span>
            </span>
          </Link>
        )}
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between bg-background/90 px-4 backdrop-blur md:hidden">
        <Link to="/">
          <Logo />
        </Link>
        <Link
          to="/profile"
          aria-label="Профиль"
          className="flex size-11 items-center justify-center rounded-full bg-primary font-display text-lg font-extrabold text-primary-foreground"
        >
          {user?.displayName.slice(0, 1).toUpperCase() ?? <User className="size-5" />}
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[96rem] px-4 pt-3 pb-36 md:px-10 md:pt-10 md:pb-12">
        {children}
      </main>

      {showBanner && (
        <Link
          to="/workout"
          className="fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 flex h-14 items-center gap-3 rounded-full bg-foreground pr-2.5 pl-5 text-base font-bold text-background shadow-xl md:hidden"
        >
          <span className="size-2.5 animate-pulse rounded-full bg-primary" />
          <span className="min-w-0 flex-1 truncate">{banner.name}</span>
          <span className="font-display tabular-nums">{formatClock(banner.elapsedSec)}</span>
          <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Play className="size-4 fill-current" />
          </span>
        </Link>
      )}

      {/* Mobile tab bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-card/95 backdrop-blur md:hidden">
        <div className="grid h-[4.5rem] grid-cols-5">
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
                    'flex flex-col items-center justify-center gap-1 text-xs font-semibold text-foreground/60',
                    isActive && 'text-primary',
                  )
                }
              >
                {center ? (
                  <span className="relative -mt-6 flex size-14 items-center justify-center rounded-full border-4 border-background bg-primary text-primary-foreground shadow-lg shadow-primary/30">
                    <item.icon className="size-7" strokeWidth={2.25} />
                    {banner.active && (
                      <span className="absolute top-0 right-0 size-3 rounded-full border-2 border-background bg-warning" />
                    )}
                  </span>
                ) : (
                  <item.icon className="size-6" strokeWidth={2.1} />
                )}
                {item.label}
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={cn(
              'flex flex-col items-center justify-center gap-1 text-xs font-semibold text-foreground/60',
              MOBILE_MORE.some((item) => pathname.startsWith(item.to)) && 'text-primary',
            )}
          >
            <Menu className="size-6" strokeWidth={2.1} />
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
                    'flex h-16 items-center gap-3 rounded-2xl bg-muted px-4 text-base font-semibold',
                    isActive && 'bg-tint-orange text-primary',
                  )
                }
              >
                <item.icon className="size-6" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
