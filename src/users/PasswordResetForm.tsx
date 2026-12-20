import { useId, useState, type FormEvent } from 'react'
import { useFetcher } from 'react-router'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { t } from '../i18n/t.ts'
import { takeTemporaryPassword } from './temporaryPassword.ts'
import { TemporaryPasswordFields } from './TemporaryPasswordFields.tsx'
import type { User } from './types.ts'
import type { userAction } from './userAction.ts'
import page from '../components/Page.module.css'
import { Icon } from '../components/Icon.tsx'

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
    <section aria-labelledby={`${user.id}-password`} className={page.card}>
      <h2 id={`${user.id}-password`}>
        <Icon name="lock" />
        {t('password.title')}
      </h2>
      <p id={hintId} className={page.hint}>
        {t('password.hint')}
      </p>
      <form onSubmit={handleSubmit} className={page.inlineForm}>
        <TemporaryPasswordFields
          mismatch={mismatch}
          error={result?.status === 'error' ? result.error.fieldErrors.temporaryPassword : undefined}
          hintId={hintId}
        />
        <button type="submit" disabled={fetcher.state !== 'idle'}>
          <Icon name="lock" />
          {t('password.submit')}
        </button>
      </form>
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && (
        <output className={page.saved}>{t('password.saved', { name: user.name })}</output>
      )}
    </section>
  )
}
