import { Link, useLocation } from 'react-router'
import { backState } from '../components/backTo.ts'
import { EmptyState } from '../components/EmptyState.tsx'
import { t } from '../i18n/t.ts'
import page from '../components/Page.module.css'
import { Icon } from '../components/Icon.tsx'
import styles from './ApplicationPage.module.css'
import type { Application, Client } from './types.ts'

type ApplicationClientsProps = {
  application: Application
  clients: Client[]
}

/** The application's clients, each linking to its page, and the link to register one. */
export function ApplicationClients({ application, clients }: ApplicationClientsProps) {
  const location = useLocation()
  const path = `/applications/${encodeURIComponent(application.code)}/clients`
  const headingId = `${application.code}-clients`

  return (
    <section aria-labelledby={headingId} className={page.card}>
      <h2 id={headingId}>
        <Icon name="gate" />
        {t('clients.title')}
      </h2>
      {application.active ? (
        <p>
          <Link to={`${path}/new`} state={backState(location)} className={page.actionLink}>
            <Icon name="plus" />
            {t('clients.register')}
          </Link>
        </p>
      ) : (
        <p className={page.hint}>{t('clients.closed')}</p>
      )}
      {clients.length === 0 ? (
        <EmptyState text={t('clients.none')} />
      ) : (
        <table aria-labelledby={headingId}>
          <thead>
            <tr>
              <th scope="col">{t('clients.column.clientId')}</th>
              <th scope="col">{t('clients.column.name')}</th>
              <th scope="col">{t('clients.column.redirectUris')}</th>
              <th scope="col">{t('clients.column.scopes')}</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((client) => (
              <tr key={client.clientId}>
                <td>
                  <Link to={`${path}/${encodeURIComponent(client.clientId)}`} state={backState(location)}>
                    {client.clientId}
                  </Link>
                </td>
                <td>{client.name}</td>
                <td>
                  <ul className={styles.uriList}>
                    {client.redirectUris.map((uri) => (
                      <li key={uri}>{uri}</li>
                    ))}
                  </ul>
                </td>
                <td>{client.scopes.join(', ')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}
