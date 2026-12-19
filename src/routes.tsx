import { redirect, type RouteObject } from 'react-router'
import { applicationAction } from './applications/applicationAction.ts'
import { applicationLoader } from './applications/applicationLoader.ts'
import { ApplicationPage } from './applications/ApplicationPage.tsx'
import { applicationsLoader } from './applications/applicationsLoader.ts'
import { ApplicationsPage } from './applications/ApplicationsPage.tsx'
import { clientAction } from './applications/clientAction.ts'
import { clientLoader } from './applications/clientLoader.ts'
import { ClientPage } from './applications/ClientPage.tsx'
import { newApplicationAction } from './applications/newApplicationAction.ts'
import { newClientAction } from './applications/newClientAction.ts'
import { newClientLoader } from './applications/newClientLoader.ts'
import { NewClientPage } from './applications/NewClientPage.tsx'
import { NewApplicationPage } from './applications/NewApplicationPage.tsx'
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
      { path: 'applications', loader: applicationsLoader, element: <ApplicationsPage /> },
      { path: 'applications/new', action: newApplicationAction, element: <NewApplicationPage /> },
      {
        path: 'applications/:code',
        loader: applicationLoader,
        action: applicationAction,
        element: <ApplicationPage />,
      },
      {
        path: 'applications/:code/clients/new',
        loader: newClientLoader,
        action: newClientAction,
        element: <NewClientPage />,
      },
      {
        path: 'applications/:code/clients/:clientId',
        loader: clientLoader,
        action: clientAction,
        element: <ClientPage />,
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]
