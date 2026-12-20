import { useFetcher } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { t } from '../i18n/t.ts'
import type { User } from './types.ts'
import type { userAction } from './userAction.ts'
import page from '../components/Page.module.css'
import styles from './UserPage.module.css'
import { Icon } from '../components/Icon.tsx'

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
          icon="power"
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
            <Icon name="power" />
            {t('user.reactivate')}
          </button>
        </fetcher.Form>
      )}
      {isMe && user.active && <p className={page.hint}>{t('user.deactivate.self')}</p>}
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && (
        <output className={page.saved}>
          {user.active ? t('user.saved.active') : t('user.saved.inactive')}
        </output>
      )}
    </div>
  )
}
