import { useEffect } from 'react'
import { Link, useRouteError } from 'react-router'
import { ApiError } from '../api/ApiError.ts'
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

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main>
      <h1>{t('error.title')}</h1>
      {error instanceof ApiError ? <ErrorMessage error={error} /> : text && <p>{text}</p>}
      <Link to="/">{t('error.tryAgain')}</Link>
    </main>
  )
}
