import { useEffect } from 'react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { ApiError } from '../api/ApiError.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { t } from '../i18n/t.ts'

type ErrorPageProps = {
  /** What went wrong, when the route knows better than "something went wrong". */
  text?: string
}

/**
 * A route's errorElement: a page that doesn't exist, an API error a loader threw (translated by
 * its code, with the request id) or any other error the page can't handle.
 */
export function ErrorPage({ text }: ErrorPageProps) {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404

  useEffect(() => {
    if (!notFound) {
      console.error(error)
    }
  }, [error, notFound])

  if (notFound) {
    return (
      <main>
        <h1>{t('error.notFound.title')}</h1>
        <p>{t('error.notFound.text')}</p>
        <Link to="/">{t('error.home')}</Link>
      </main>
    )
  }

  return (
    <main>
      <h1>{t('error.title')}</h1>
      {error instanceof ApiError ? <ErrorMessage error={error} /> : text && <p>{text}</p>}
      <Link to="/">{t('error.tryAgain')}</Link>
    </main>
  )
}
