import { useLoaderData, useSearchParams } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { formatDateTime } from '../i18n/formatDateTime.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import styles from './ApplicationPage.module.css'
import { ClientDeleteForm } from './ClientDeleteForm.tsx'
import { ClientEditForm } from './ClientEditForm.tsx'
import type { clientLoader } from './clientLoader.ts'

/** One client: details, edit and, last, delete. */
export function ClientPage() {
  const client = useLoaderData<typeof clientLoader>()
  const [searchParams] = useSearchParams()

  return (
    <>
      <title>{pageTitle(client.name, client.application.name, t('applications.title'))}</title>
      <BackLink
        to={`/applications/${encodeURIComponent(client.application.code)}`}
        label={t('client.back')}
      />
      <h1>{client.name}</h1>
      {/* After registering the client (see newClientAction). */}
      {searchParams.has('created') && (
        <output className={styles.saved}>{t('client.createdMessage', { clientId: client.clientId })}</output>
      )}
      <dl className={styles.details}>
        <dt>{t('client.clientId')}</dt>
        <dd>{client.clientId}</dd>
        <dt>{t('client.application')}</dt>
        <dd>
          {client.application.name} ({client.application.code})
        </dd>
        <dt>{t('client.created')}</dt>
        <dd>
          <time dateTime={client.createdAt}>{formatDateTime(client.createdAt)}</time>
        </dd>
      </dl>

      <ClientEditForm client={client} />

      {/* Last: deleting is final. */}
      <ClientDeleteForm client={client} />
    </>
  )
}
