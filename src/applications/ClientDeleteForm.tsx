import { useFetcher } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { config } from '../config.ts'
import { t } from '../i18n/t.ts'
import styles from './ApplicationPage.module.css'
import type { clientAction } from './clientAction.ts'
import type { Client } from './types.ts'

type ClientDeleteFormProps = {
  client: Client
}

/** Deletes the client after asking (it's final); warns harder when it is this admin UI's own client. */
export function ClientDeleteForm({ client }: ClientDeleteFormProps) {
  const fetcher = useFetcher<typeof clientAction>({ key: `delete-${client.clientId}` })
  const isMine = client.clientId === config.clientId
  const result = fetcher.data

  return (
    <section aria-labelledby={`${client.clientId}-delete`}>
      <h2 id={`${client.clientId}-delete`}>{t('client.delete.title')}</h2>
      {isMine && <p className={styles.hint}>{t('client.delete.mine')}</p>}
      <ConfirmButton
        label={t('client.delete')}
        title={t('client.delete.confirmTitle', { clientId: client.clientId })}
        message={
          isMine
            ? `${t('client.delete.text', { clientId: client.clientId })} ${t('client.delete.mine')}`
            : t('client.delete.text', { clientId: client.clientId })
        }
        confirmLabel={t('client.delete')}
        disabled={fetcher.state !== 'idle'}
        onConfirm={() => fetcher.submit({ intent: 'delete' }, { method: 'post' })}
      />
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
    </section>
  )
}
