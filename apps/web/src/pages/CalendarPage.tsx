import { format, isSameMonth, parseISO } from 'date-fns';
import { CalendarPlus, ChevronLeft, ChevronRight, ClipboardList, History, Play, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { ColorDot, ErrorState, PageHeader } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/native-select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import type { ScheduleStatus } from '@/generated/graphql';
import { type ScheduleEntry, useCalendar } from '@/hooks/useCalendar';
import { errorMessage } from '@/lib/errors';
import { formatDate, toDateScalar } from '@/lib/format';
import { SCHEDULE_STATUS_LABEL } from '@/lib/labels';
import { cn } from '@/lib/utils';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

const STATUS_DOT: Record<ScheduleStatus, string> = {
  PLANNED: 'bg-primary',
  DONE: 'bg-success',
  MISSED: 'bg-destructive',
};
const STATUS_BADGE: Record<ScheduleStatus, 'default' | 'success' | 'destructive'> = {
  PLANNED: 'default',
  DONE: 'success',
  MISSED: 'destructive',
};

/** /calendar — schedule by month / week (View). */
export function CalendarPage() {
  const c = useCalendar();
  const title =
    c.view === 'month'
      ? format(c.cursor, 'LLLL yyyy')
      : `${formatDate(toDateScalar(c.days[0]), 'd MMM')} — ${formatDate(toDateScalar(c.days[6]), 'd MMM yyyy')}`;
  const visible = [...c.byDay.values()]
    .flat()
    .filter((e) => c.view === 'week' || isSameMonth(parseISO(e.date), c.cursor));
  const counts = {
    PLANNED: visible.filter((e) => e.status === 'PLANNED').length,
    DONE: visible.filter((e) => e.status === 'DONE').length,
    MISSED: visible.filter((e) => e.status === 'MISSED').length,
  } satisfies Record<ScheduleStatus, number>;
  const upcoming = visible
    .filter((e) => e.status === 'PLANNED' && e.date >= c.today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 5);

  return (
    <div>
      <PageHeader
        title="Календарь"
        description="Назначайте планы на дни и стартуйте тренировку из записи"
        actions={
          <div className="flex rounded-full bg-muted p-1" role="tablist" aria-label="Вид календаря">
            {(['month', 'week'] as const).map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={c.view === v}
                onClick={() => c.setView(v)}
                className={cn(
                  'h-10 rounded-full px-5 text-base font-semibold text-muted-foreground',
                  c.view === v && 'bg-card text-foreground shadow-sm',
                )}
              >
                {v === 'month' ? 'Месяц' : 'Неделя'}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <Card className="gap-0 overflow-hidden p-0">
          <div className="flex flex-wrap items-center gap-2 px-4 py-4 md:px-6">
            <h2 className="min-w-0 flex-1 truncate max-sm:basis-full text-xl font-extrabold md:text-2xl first-letter:uppercase">
              {title}
            </h2>
            <Button
              variant="ghost"
              size="sm"
              className="px-2.5 max-sm:mr-auto max-sm:-ml-2.5"
              onClick={c.goToday}
            >
              Сегодня
            </Button>
            <Button variant="outline" size="icon-sm" onClick={c.prev} aria-label="Назад">
              <ChevronLeft />
            </Button>
            <Button variant="outline" size="icon-sm" onClick={c.next} aria-label="Вперёд">
              <ChevronRight />
            </Button>
          </div>

          {c.error && !c.byDay.size ? (
            <div className="p-4">
              <ErrorState message={errorMessage(c.error)} onRetry={c.refetch} />
            </div>
          ) : c.view === 'month' ? (
            <>
              <div className="grid grid-cols-7 border-y bg-muted/60 text-center text-sm font-bold text-foreground/70 md:text-base">
                {WEEKDAYS.map((d) => (
                  <span key={d} className="py-2.5">
                    {d}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {c.days.map((day) => {
                  const key = toDateScalar(day);
                  const entries = c.byDay.get(key) ?? [];
                  const outside = !isSameMonth(day, c.cursor);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => c.selectDay(key)}
                      className={cn(
                        'flex min-h-16 min-w-0 flex-col items-center gap-1 border-r border-b p-1 transition-colors hover:bg-accent md:min-h-28 md:items-stretch md:p-2 [&:nth-child(7n)]:border-r-0',
                        outside && 'bg-muted/30 text-muted-foreground/50',
                        key === c.today && 'bg-tint-orange/60',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-8 items-center justify-center rounded-full font-display text-base font-extrabold md:size-9 md:text-lg',
                          key === c.today && 'bg-primary text-primary-foreground',
                        )}
                      >
                        {day.getDate()}
                      </span>
                      {c.loading ? (
                        <Skeleton className="h-2 w-6" />
                      ) : (
                        <>
                          <span className="flex flex-wrap justify-center gap-1 md:hidden">
                            {entries.map((e) => (
                              <span
                                key={e.id}
                                className={cn('size-2.5 rounded-full', STATUS_DOT[e.status])}
                              />
                            ))}
                          </span>
                          <span className="hidden space-y-1 md:block">
                            {entries.slice(0, 3).map((e) => (
                              <EntryPill key={e.id} entry={e} />
                            ))}
                          </span>
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="divide-y border-t">
              {c.days.map((day) => {
                const key = toDateScalar(day);
                const entries = c.byDay.get(key) ?? [];
                return (
                  <div
                    key={key}
                    className={cn(
                      'flex items-start gap-4 px-4 py-4 md:px-6',
                      key === c.today && 'bg-tint-orange/60',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => c.selectDay(key)}
                      className="w-14 shrink-0 text-center"
                    >
                      <span className="block text-sm font-bold text-muted-foreground uppercase">
                        {format(day, 'EEEEEE')}
                      </span>
                      <span
                        className={cn(
                          'block font-display text-3xl font-black',
                          key === c.today && 'text-primary',
                        )}
                      >
                        {day.getDate()}
                      </span>
                    </button>
                    <div className="min-w-0 flex-1 space-y-2 pt-1">
                      {c.loading ? (
                        <Skeleton className="h-10 w-full" />
                      ) : entries.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => c.selectDay(key)}
                          className="flex h-11 items-center gap-2 text-base text-muted-foreground hover:text-foreground"
                        >
                          <CalendarPlus className="size-5" />
                          Назначить план
                        </button>
                      ) : (
                        entries.map((e) => (
                          <EntryRow
                            key={e.id}
                            entry={e}
                            starting={c.starting}
                            busy={c.busy}
                            onStart={() => c.startEntry(e.id)}
                            onCancel={() => void c.cancel(e.id)}
                          />
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <aside className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-1">
          <Card className="gap-4">
            <CardHeader>
              <CardTitle>{c.view === 'month' ? 'За месяц' : 'За неделю'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(Object.keys(STATUS_DOT) as ScheduleStatus[]).map((s) => (
                <div key={s} className="flex items-center gap-3 rounded-2xl bg-muted px-4 py-2.5">
                  <span className={cn('size-3 shrink-0 rounded-full', STATUS_DOT[s])} />
                  <span className="flex-1 text-base font-semibold">{SCHEDULE_STATUS_LABEL[s]}</span>
                  <span className="font-display text-2xl font-black">{counts[s]}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="gap-4">
            <CardHeader>
              <CardTitle>Ближайшие</CardTitle>
            </CardHeader>
            <CardContent>
              {upcoming.length === 0 ? (
                <p className="text-base text-muted-foreground">
                  Впереди ничего не запланировано. Нажмите на день, чтобы назначить план.
                </p>
              ) : (
                <ul className="space-y-2">
                  {upcoming.map((e) => (
                    <li key={e.id}>
                      <button
                        type="button"
                        onClick={() => c.selectDay(e.date)}
                        className="flex w-full items-center gap-3 rounded-2xl bg-muted px-3 py-2.5 text-left transition-colors hover:bg-accent"
                      >
                        <span className="flex w-11 shrink-0 flex-col items-center rounded-xl bg-card py-1">
                          <span className="text-xs font-bold text-muted-foreground uppercase">
                            {formatDate(e.date, 'EEEEEE')}
                          </span>
                          <span className="font-display text-lg leading-tight font-black">
                            {formatDate(e.date, 'd')}
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{e.plan.name}</span>
                          <span className="text-sm text-muted-foreground">
                            {e.date === c.today ? 'Сегодня' : formatDate(e.date, 'd MMMM')}
                          </span>
                        </span>
                        <ColorDot color={e.plan.color} className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>

      <DaySheet
        day={c.selectedDay}
        entries={c.selectedDay ? (c.byDay.get(c.selectedDay) ?? []) : []}
        plans={c.plans}
        today={c.today}
        busy={c.busy}
        starting={c.starting}
        onClose={() => c.selectDay(null)}
        onAssign={(planId) => c.selectedDay && void c.assign(planId, c.selectedDay)}
        onStart={(id) => c.startEntry(id)}
        onCancel={(id) => void c.cancel(id)}
      />
    </div>
  );
}

function EntryPill({ entry }: { entry: ScheduleEntry }) {
  return (
    <span
      className={cn(
        'flex items-start gap-1.5 rounded-lg px-2 py-1 text-left text-sm leading-snug font-semibold',
        entry.status === 'PLANNED' && 'bg-primary/15 text-primary',
        entry.status === 'DONE' && 'bg-success/15 text-success',
        entry.status === 'MISSED' && 'bg-destructive/15 text-destructive line-through',
      )}
    >
      <ColorDot color={entry.plan.color} className="mt-1.5 size-2" />
      <span className="line-clamp-2 min-w-0 break-words">{entry.plan.name}</span>
    </span>
  );
}

function EntryRow({
  entry,
  starting,
  busy,
  onStart,
  onCancel,
}: {
  entry: ScheduleEntry;
  starting: boolean;
  busy: boolean;
  onStart(): void;
  onCancel(): void;
}) {
  return (
    <div className="flex items-center gap-2">
      <ColorDot color={entry.plan.color} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-lg font-bold">{entry.plan.name}</p>
        <Badge variant={STATUS_BADGE[entry.status]} className="mt-0.5">
          {SCHEDULE_STATUS_LABEL[entry.status]}
        </Badge>
      </div>
      {entry.status === 'DONE' && entry.sessionId ? (
        <Button asChild size="sm" variant="ghost">
          <Link to={`/history/${entry.sessionId}`}>
            <History />
            Итоги
          </Link>
        </Button>
      ) : entry.status !== 'DONE' ? (
        <>
          {!entry.sessionId && (
            <Button size="sm" onClick={onStart} disabled={starting}>
              <Play className="fill-current" />
              Начать
            </Button>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Убрать из календаря"
            onClick={onCancel}
            disabled={busy}
          >
            <Trash2 />
          </Button>
        </>
      ) : null}
    </div>
  );
}

function DaySheet({
  day,
  entries,
  plans,
  today,
  busy,
  starting,
  onClose,
  onAssign,
  onStart,
  onCancel,
}: {
  day: string | null;
  entries: ScheduleEntry[];
  plans: { id: string; name: string }[];
  today: string;
  busy: boolean;
  starting: boolean;
  onClose(): void;
  onAssign(planId: string): void;
  onStart(id: string): void;
  onCancel(id: string): void;
}) {
  const [planId, setPlanId] = useState('');
  const chosen = planId || plans[0]?.id || '';

  return (
    <Sheet open={day !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="bottom"
        className="md:inset-x-auto md:right-0 md:left-auto md:w-[28rem] md:rounded-tr-none"
      >
        {day && (
          <>
            <SheetHeader>
              <SheetTitle className="first-letter:uppercase">
                {format(parseISO(day), 'EEEE, d MMMM')}
              </SheetTitle>
              <SheetDescription>
                {day < today ? 'Прошедший день' : 'Тренировки на этот день'}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-5 px-5 pb-8">
              {entries.length === 0 ? (
                <p className="text-base text-muted-foreground">На этот день ничего не запланировано.</p>
              ) : (
                <div className="space-y-3">
                  {entries.map((e) => (
                    <EntryRow
                      key={e.id}
                      entry={e}
                      busy={busy}
                      starting={starting}
                      onStart={() => onStart(e.id)}
                      onCancel={() => onCancel(e.id)}
                    />
                  ))}
                </div>
              )}

              {plans.length === 0 ? (
                <div className="rounded-2xl border border-dashed p-4 text-center text-sm text-muted-foreground">
                  <ClipboardList className="mx-auto mb-2 size-5" />
                  Сначала создайте план —{' '}
                  <Link to="/plans/new" className="text-primary hover:underline">
                    новый план
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  <span className="text-base font-bold">Назначить план</span>
                  <div className="flex gap-2">
                    <NativeSelect
                      value={chosen}
                      onChange={(e) => setPlanId(e.target.value)}
                      aria-label="План"
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </NativeSelect>
                    <Button onClick={() => chosen && onAssign(chosen)} disabled={busy || !chosen}>
                      <CalendarPlus />
                      Назначить
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
