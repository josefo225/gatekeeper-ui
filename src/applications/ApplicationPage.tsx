import { useLoaderData, useSearchParams } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { formatDateTime } from '../i18n/formatDateTime.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { whoChanged } from '../users/names.ts'
import { ApplicationActiveForm } from './ApplicationActiveForm.tsx'
import type { applicationLoader } from './applicationLoader.ts'
import styles from './ApplicationPage.module.css'
import { ApplicationRenameForm } from './ApplicationRenameForm.tsx'

/** One application: details, rename and, last, close / reopen. */
export function ApplicationPage() {
  const { application, myId, names } = useLoaderData<typeof applicationLoader>()
  const [searchParams] = useSearchParams()

  return (
    <>
      <title>{pageTitle(application.name, t('applications.title'))}</title>
      <BackLink to="/applications" label={t('applications.back')} />
      <h1>
        {application.name}
        {!application.active && ' '}
        {!application.active && <span className={styles.closedTag}>{t('application.closedTag')}</span>}
      </h1>
      {/* After creating the application (see newApplicationAction). */}
      {searchParams.has('created') && (
        <output className={styles.saved}>
          {t('application.createdMessage', { name: application.name })}
        </output>
      )}
      <dl className={styles.details}>
        <dt>{t('application.code')}</dt>
        <dd>{application.code}</dd>
        <dt>{t('application.status')}</dt>
        <dd>{application.active ? t('applications.open') : t('applications.closed')}</dd>
        <dt>{t('application.created')}</dt>
        <dd>
          <time dateTime={application.createdAt}>{formatDateTime(application.createdAt)}</time>
        </dd>
        <dt>{t('application.updated')}</dt>
        <dd>
          {t('user.changedBy', {
            date: formatDateTime(application.updatedAt),
            who: whoChanged(application.updatedBy, myId, names),
          })}
        </dd>
      </dl>

      <ApplicationRenameForm application={application} />

      {/* Last: the action that stops the application's clients. */}
      <ApplicationActiveForm application={application} />
    </>
  )
}
