import { ClipboardList, Copy, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { EmptyState, ErrorState, ListSkeleton, PageHeader } from '@/components/common';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { usePlans } from '@/hooks/usePlans';
import { errorMessage } from '@/lib/errors';
import { plural } from '@/lib/format';
import { MUSCLE_LABEL } from '@/lib/labels';

/** /plans — workout templates (View). */
export function PlansPage() {
  const p = usePlans();
  const [toDelete, setToDelete] = useState<{ id: string; name: string } | null>(null);

  return (
    <div>
      <PageHeader
        title="Планы"
        description="Шаблоны тренировок: упражнения, подходы, вес и отдых"
        actions={
          <Button asChild>
            <Link to="/plans/new">
              <Plus />
              Новый план
            </Link>
          </Button>
        }
      />

      {p.loading ? (
        <ListSkeleton rows={4} className="grid gap-3 space-y-0 sm:grid-cols-2 [&>*]:h-40" />
      ) : p.error && p.plans.length === 0 ? (
        <ErrorState message={errorMessage(p.error)} onRetry={p.refetch} />
      ) : p.plans.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="Создайте первый план"
          description="Например, «Верх тела» или «Ноги»: упражнения по порядку с целевыми подходами и весом."
          action={
            <Button asChild>
              <Link to="/plans/new">
                <Plus />
                Создать план
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {p.plans.map((plan) => {
            const muscles = [...new Set(plan.exercises.map((e) => MUSCLE_LABEL[e.exercise.muscleGroup]))];
            const sets = plan.exercises.reduce((n, e) => n + e.targetSets, 0);
            return (
              <Card key={plan.id} className="relative gap-3 overflow-hidden pt-6 pb-4">
                <span
                  className="absolute inset-x-0 top-0 h-1.5 bg-primary"
                  style={plan.color ? { backgroundColor: plan.color } : undefined}
                />
                <Link to={`/plans/${plan.id}`} className="block px-5">
                  <h2 className="truncate text-xl font-extrabold">{plan.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {plan.exercises.length}{' '}
                    {plural(plan.exercises.length, ['упражнение', 'упражнения', 'упражнений'])} · {sets}{' '}
                    {plural(sets, ['подход', 'подхода', 'подходов'])}
                  </p>
                  <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted-foreground/80">
                    {plan.description || muscles.join(', ') || 'Без упражнений'}
                  </p>
                </Link>
                <div className="flex items-center gap-1 px-4">
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => p.start(plan.id)}
                    disabled={p.starting || plan.exercises.length === 0}
                  >
                    <Play className="fill-current" />
                    Начать
                  </Button>
                  <Button asChild size="icon-sm" variant="ghost" aria-label="Редактировать">
                    <Link to={`/plans/${plan.id}`}>
                      <Pencil />
                    </Link>
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Дублировать"
                    onClick={() => void p.duplicate(plan.id)}
                  >
                    <Copy />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label="Удалить"
                    className="hover:text-destructive"
                    onClick={() => setToDelete({ id: plan.id, name: plan.name })}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title="Удалить план?"
        description={`План «${toDelete?.name ?? ''}» исчезнет из списка. История тренировок по нему сохранится.`}
        confirmLabel="Удалить"
        destructive
        busy={p.deleting}
        onConfirm={async () => {
          if (toDelete && (await p.remove(toDelete.id))) setToDelete(null);
        }}
      />
    </div>
  );
}
