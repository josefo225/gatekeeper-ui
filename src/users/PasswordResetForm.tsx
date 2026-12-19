import { useId, useState, type FormEvent } from 'react'
import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { t } from '../i18n/t.ts'
import { takeTemporaryPassword } from './temporaryPassword.ts'
import { TemporaryPasswordFields } from './TemporaryPasswordFields.tsx'
import type { User } from './types.ts'
import type { userAction } from './userAction.ts'
import styles from './UserPage.module.css'

type PasswordResetFormProps = {
  user: User
}

/**
 * Sets a temporary password the admin types (twice). It is sent once and the fields are
 * cleared right away: it is never kept, logged or shown back.
 */
export function PasswordResetForm({ user }: PasswordResetFormProps) {
  const fetcher = useFetcher<typeof userAction>({ key: `password-${user.id}` })
  const [mismatch, setMismatch] = useState(false)
  // A mismatch is a new attempt: the last send's result no longer applies.
  const result = mismatch ? undefined : fetcher.data
  const hintId = useId()

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const temporaryPassword = takeTemporaryPassword(event.currentTarget)
    setMismatch(temporaryPassword === null)
    if (temporaryPassword !== null) {
      fetcher.submit(
        { intent: 'resetPassword', temporaryPassword, version: String(user.version) },
        { method: 'post' },
      )
    }
  }

  return (
    <section aria-labelledby={`${user.id}-password`}>
      <h2 id={`${user.id}-password`}>{t('password.title')}</h2>
      <p id={hintId} className={styles.hint}>
        {t('password.hint')}
      </p>
      <form onSubmit={handleSubmit} className={styles.grantForm}>
        <TemporaryPasswordFields
          mismatch={mismatch}
          error={result?.status === 'error' ? result.error.fieldErrors.temporaryPassword : undefined}
          hintId={hintId}
        />
        <button type="submit" disabled={fetcher.state !== 'idle'}>
          {t('password.submit')}
        </button>
      </form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && (
        <output className={styles.saved}>{t('password.saved', { name: user.name })}</output>
      )}
    </section>
  )
}
