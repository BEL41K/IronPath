import { AlertTriangle, Loader2, RotateCw } from 'lucide-react';
import { lazy, Suspense } from 'react';
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  RouterProvider,
  useLocation,
  useRouteError,
} from 'react-router';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { useAuth } from '@/hooks/auth-context';
import { AuthPage } from '@/pages/AuthPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { LogPastWorkoutPage } from '@/pages/LogPastWorkoutPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlanEditorPage } from '@/pages/PlanEditorPage';
import { PlansPage } from '@/pages/PlansPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { SessionDetailPage } from '@/pages/SessionDetailPage';
import { WorkoutPage } from '@/pages/WorkoutPage';

// Chart-heavy screens (Recharts) load on demand.
const ProgressPage = lazy(() => import('@/pages/ProgressPage'));
const ExercisesPage = lazy(() => import('@/pages/ExercisesPage'));

function PageFallback() {
  return (
    <div className="flex h-60 items-center justify-center text-muted-foreground">
      <Loader2 className="size-6 animate-spin" />
    </div>
  );
}

/** Last-resort screen for a render error (instead of the router's developer page). */
function RouteError() {
  const error = useRouteError();
  console.error(error);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <AlertTriangle className="size-10 text-destructive" />
      <div>
        <h1 className="text-xl font-bold">Что-то пошло не так</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ваши данные сохранены на сервере — обновите страницу.
        </p>
      </div>
      <Button onClick={() => window.location.reload()}>
        <RotateCw />
        Обновить
      </Button>
    </main>
  );
}

function RequireAuth() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function GuestOnly() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/" replace /> : <Outlet />;
}

const router = createBrowserRouter([
  {
    element: <GuestOnly />,
    errorElement: <RouteError />,
    children: [
      { path: '/login', element: <AuthPage mode="login" /> },
      { path: '/register', element: <AuthPage mode="register" /> },
    ],
  },
  {
    element: <RequireAuth />,
    errorElement: <RouteError />,
    children: [
      {
        element: (
          <AppLayout>
            <Suspense fallback={<PageFallback />}>
              <Outlet />
            </Suspense>
          </AppLayout>
        ),
        children: [
          { path: '/', element: <DashboardPage /> },
          { path: '/workout', element: <WorkoutPage /> },
          { path: '/plans', element: <PlansPage /> },
          { path: '/plans/new', element: <PlanEditorPage /> },
          { path: '/plans/:id', element: <PlanEditorPage /> },
          { path: '/exercises', element: <ExercisesPage /> },
          { path: '/calendar', element: <CalendarPage /> },
          { path: '/history', element: <HistoryPage /> },
          { path: '/history/new', element: <LogPastWorkoutPage /> },
          { path: '/history/:id', element: <SessionDetailPage /> },
          { path: '/progress', element: <ProgressPage /> },
          { path: '/profile', element: <ProfilePage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);

export function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster />
    </>
  );
}
