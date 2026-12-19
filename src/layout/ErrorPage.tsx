import { useEffect } from 'react'
import { Link, useRouteError } from 'react-router'
import { ApiError } from '../api/ApiError.ts'
import { NotAdminPage } from '../auth/NotAdminPage.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { t } from '../i18n/t.ts'

type ErrorPageProps = {
  /** What went wrong, when the route knows better than "something went wrong". */
  text?: string
}

/**
 * A route's errorElement: an API error a loader threw (translated by its code, with the request
 * id) or any other error the page can't handle. Unknown addresses get NotFoundPage instead.
 */
export function ErrorPage({ text }: ErrorPageProps) {
  const error = useRouteError()
  const user = useAuthUser()
  const forbidden = error instanceof ApiError && error.status === 403

  useEffect(() => {
    if (!forbidden) {
      console.error(error)
    }
  }, [error, forbidden])

  if (forbidden) {
    // A page's loader was refused: the user isn't an admin (any more).
    return <NotAdminPage email={user?.profile.email ?? user?.profile.sub ?? ''} />
  }

  return (
    <main>
      <h1>{t('error.title')}</h1>
      {error instanceof ApiError ? <ErrorMessage error={error} /> : text && <p>{text}</p>}
      <Link to="/">{t('error.tryAgain')}</Link>
    </main>
  )
}
