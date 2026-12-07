import { Compass } from 'lucide-react';
import { Link } from 'react-router';
import { EmptyState } from '@/components/common';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <EmptyState
      icon={Compass}
      title="Страница не найдена"
      description="Похоже, такой страницы нет. Вернитесь на главную."
      action={
        <Button asChild>
          <Link to="/">На главную</Link>
        </Button>
      }
      className="mt-10"
    />
  );
}
