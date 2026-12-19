import { useFetcher } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { t } from '../i18n/t.ts'
import type { User } from './types.ts'
import type { userAction } from './userAction.ts'
import styles from './UserPage.module.css'

type UserActiveFormProps = {
  user: User
  /** The page shows the admin's own account: the API refuses to deactivate it. */
  isMe: boolean
}

/** Deactivate (asks first) or reactivate the user. */
export function UserActiveForm({ user, isMe }: UserActiveFormProps) {
  const fetcher = useFetcher<typeof userAction>({ key: `active-${user.id}` })
  const busy = fetcher.state !== 'idle'
  const result = fetcher.data

  return (
    <div className={styles.actions}>
      {user.active ? (
        <ConfirmButton
          label={t('user.deactivate')}
          title={t('user.deactivate.title', { name: user.name })}
          message={t('user.deactivate.text', { name: user.name })}
          confirmLabel={t('user.deactivate')}
          disabled={isMe || busy}
          onConfirm={() =>
            fetcher.submit(
              { intent: 'setActive', active: 'false', version: String(user.version) },
              { method: 'post' },
            )
          }
        />
      ) : (
        <fetcher.Form method="post">
          <input type="hidden" name="intent" value="setActive" />
          <input type="hidden" name="active" value="true" />
          <input type="hidden" name="version" value={user.version} />
          <button type="submit" disabled={busy}>
            {t('user.reactivate')}
          </button>
        </fetcher.Form>
      )}
      {isMe && user.active && <p className={styles.hint}>{t('user.deactivate.self')}</p>}
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && (
        <output className={styles.saved}>
          {user.active ? t('user.saved.active') : t('user.saved.inactive')}
        </output>
      )}
    </div>
  )
}
