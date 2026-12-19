import { redirect, type RouteObject } from 'react-router'
import { ApplicationsPage } from './applications/ApplicationsPage.tsx'
import { callbackLoader, requireLogin } from './auth/authRoutes.ts'
import { t } from './i18n/t.ts'
import { AppLayout } from './layout/AppLayout.tsx'
import { ErrorPage } from './layout/ErrorPage.tsx'
import { layoutLoader } from './layout/layoutLoader.ts'
import { NotFoundPage } from './layout/NotFoundPage.tsx'
import { newUserAction } from './users/newUserAction.ts'
import { NewUserPage } from './users/NewUserPage.tsx'
import { UsersPage } from './users/UsersPage.tsx'
import { userAction } from './users/userAction.ts'
import { userLoader } from './users/userLoader.ts'
import { UserPage } from './users/UserPage.tsx'
import { usersLoader } from './users/usersLoader.ts'

const loading = <p>{t('app.loading')}</p>

/** Every route of the app. main.tsx builds the browser router from them; tests use a memory router. */
export const routes: RouteObject[] = [
  {
    path: '/callback',
    loader: callbackLoader,
    hydrateFallbackElement: loading,
    errorElement: <ErrorPage text={t('error.loginFailed')} />,
  },
  {
    // Every page below needs a logged-in user.
    middleware: [requireLogin],
    loader: layoutLoader,
    element: <AppLayout />,
    hydrateFallbackElement: loading,
    errorElement: <ErrorPage />,
    children: [
      // The landing page: the users waiting for access.
      { index: true, loader: () => redirect('/users?hasAccess=false') },
      { path: 'users', loader: usersLoader, element: <UsersPage /> },
      { path: 'users/new', action: newUserAction, element: <NewUserPage /> },
      { path: 'users/:id', loader: userLoader, action: userAction, element: <UserPage /> },
      { path: 'applications', element: <ApplicationsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
