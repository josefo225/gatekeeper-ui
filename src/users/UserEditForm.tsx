import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { t } from '../i18n/t.ts'
import type { User } from './types.ts'
import type { userAction } from './userAction.ts'
import { UserFields } from './UserFields.tsx'
import styles from './UserPage.module.css'

type UserEditFormProps = {
  user: User
}

/** Changes the user's email and name, sending the version the page loaded. */
export function UserEditForm({ user }: UserEditFormProps) {
  // Keyed: the result stays when the form is renewed after the reload.
  const fetcher = useFetcher<typeof userAction>({ key: `edit-${user.id}` })
  const result = fetcher.data
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}

  return (
    <section aria-labelledby={`${user.id}-edit`}>
      <h2 id={`${user.id}-edit`}>{t('edit.title')}</h2>
      <p className={styles.hint}>{t('edit.hint')}</p>
      {/* A new version (saved here or elsewhere) shows the user's values as they are now. */}
      <fetcher.Form method="post" key={user.version} className={styles.grantForm}>
        <input type="hidden" name="intent" value="edit" />
        <input type="hidden" name="version" value={user.version} />
        <UserFields errors={errors} initial={user} />
        <button type="submit" disabled={fetcher.state !== 'idle'}>
          {t('edit.submit')}
        </button>
      </fetcher.Form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && <output className={styles.saved}>{t('edit.saved')}</output>}
    </section>
  )
}
