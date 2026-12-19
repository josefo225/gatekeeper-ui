import { useId, useState, type FormEvent } from 'react'
import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import fieldErrorStyles from '../components/FieldError.module.css'
import { t } from '../i18n/t.ts'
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
  const passwordError = result?.status === 'error' ? result.error.fieldErrors.temporaryPassword : undefined
  const ids = {
    password: useId(),
    confirm: useId(),
    passwordError: useId(),
    confirmError: useId(),
    hint: useId(),
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const temporaryPassword = String(data.get('temporaryPassword') ?? '')
    form.reset()
    if (temporaryPassword !== String(data.get('confirmPassword') ?? '')) {
      setMismatch(true)
      return
    }
    setMismatch(false)
    fetcher.submit(
      { intent: 'resetPassword', temporaryPassword, version: String(user.version) },
      { method: 'post' },
    )
  }

  return (
    <section aria-labelledby={`${user.id}-password`}>
      <h2 id={`${user.id}-password`}>{t('password.title')}</h2>
      <p id={ids.hint} className={styles.hint}>
        {t('password.hint')}
      </p>
      <form onSubmit={handleSubmit} className={styles.grantForm}>
        <div className={styles.field}>
          <label htmlFor={ids.password}>{t('password.new')}</label>
          <input
            id={ids.password}
            name="temporaryPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            aria-invalid={passwordError ? true : undefined}
            aria-describedby={passwordError ? `${ids.hint} ${ids.passwordError}` : ids.hint}
          />
          <FieldError id={ids.passwordError} error={passwordError} />
        </div>
        <div className={styles.field}>
          <label htmlFor={ids.confirm}>{t('password.confirm')}</label>
          <input
            id={ids.confirm}
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={128}
            aria-invalid={mismatch ? true : undefined}
            aria-describedby={mismatch ? ids.confirmError : undefined}
          />
          {mismatch && (
            <p id={ids.confirmError} className={fieldErrorStyles.fieldError}>
              {t('password.mismatch')}
            </p>
          )}
        </div>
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
