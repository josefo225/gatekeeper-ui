import { useId } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { FieldError } from '../components/FieldError.tsx'
import fieldErrorStyles from '../components/FieldError.module.css'
import { t } from '../i18n/t.ts'
import page from '../components/Page.module.css'

type TemporaryPasswordFieldsProps = {
  /** The two passwords typed last time were not the same. */
  mismatch: boolean
  /** The API's error for `temporaryPassword`. */
  error: ApiFieldError | undefined
  /** The id of a hint read with the first field. */
  hintId?: string
}

/**
 * The temporary password the admin types twice (12–128 characters). Never pre-filled: read
 * and cleared with `takeTemporaryPassword` when the form is sent.
 */
export function TemporaryPasswordFields({ mismatch, error, hintId }: TemporaryPasswordFieldsProps) {
  const ids = { password: useId(), confirm: useId(), passwordError: useId(), confirmError: useId() }
  const describedBy = [hintId, error ? ids.passwordError : undefined].filter(Boolean).join(' ')

  return (
    <>
      <div className={page.field}>
        <label htmlFor={ids.password}>{t('password.new')}</label>
        <input
          id={ids.password}
          name="temporaryPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={12}
          maxLength={128}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
        />
        <FieldError id={ids.passwordError} error={error} />
      </div>
      <div className={page.field}>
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
    </>
  )
}
