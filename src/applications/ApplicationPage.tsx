import { useLoaderData, useSearchParams } from 'react-router'
import { Badge } from '../components/Badge.tsx'
import { BackLink } from '../components/BackLink.tsx'
import { formatDateTime } from '../i18n/formatDateTime.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { whoChanged } from '../users/names.ts'
import { ApplicationActiveForm } from './ApplicationActiveForm.tsx'
import { ApplicationClients } from './ApplicationClients.tsx'
import type { applicationLoader } from './applicationLoader.ts'
import page from '../components/Page.module.css'
import { ApplicationRenameForm } from './ApplicationRenameForm.tsx'

/** One application: details, rename, its clients and, last, close / reopen. */
export function ApplicationPage() {
  const { application, clients, myId, names } = useLoaderData<typeof applicationLoader>()
  const [searchParams] = useSearchParams()
  const deletedClient = searchParams.get('clientDeleted')

  return (
    <>
      <title>{pageTitle(application.name, t('applications.title'))}</title>
      <BackLink to="/applications" label={t('applications.back')} />
      <h1>
        {application.name}
        {!application.active && ' '}
        {!application.active && <span className={page.tag}>{t('application.closedTag')}</span>}
      </h1>
      {/* After creating the application (see newApplicationAction). */}
      {searchParams.has('created') && (
        <output className={page.saved}>{t('application.createdMessage', { name: application.name })}</output>
      )}
      {/* After deleting a client (see clientAction). */}
      {deletedClient && (
        <output className={page.saved}>{t('client.deletedMessage', { clientId: deletedClient })}</output>
      )}
      <dl className={page.details}>
        <dt>{t('application.code')}</dt>
        <dd>{application.code}</dd>
        <dt>{t('application.status')}</dt>
        <dd>
          {application.active ? (
            <Badge tone="success">{t('applications.open')}</Badge>
          ) : (
            <Badge tone="neutral">{t('applications.closed')}</Badge>
          )}
        </dd>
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

      <ApplicationClients application={application} clients={clients} />

      {/* Last: the action that stops the application's clients. */}
      <ApplicationActiveForm application={application} />
    </>
  )
}
