import { useId } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { FieldError } from '../components/FieldError.tsx'
import { t } from '../i18n/t.ts'
import styles from './ApplicationPage.module.css'

type ApplicationNameFieldProps = {
  error: ApiFieldError | undefined
  /** The current name when renaming; empty for a new application. */
  initialName?: string
}

/** An application's name (required, at most 100 characters, as the API checks). */
export function ApplicationNameField({ error, initialName }: ApplicationNameFieldProps) {
  const ids = { input: useId(), error: useId() }
  return (
    <div className={styles.field}>
      <label htmlFor={ids.input}>{t('application.name')}</label>
      <input
        id={ids.input}
        name="name"
        autoComplete="off"
        required
        maxLength={100}
        defaultValue={initialName}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? ids.error : undefined}
      />
      <FieldError id={ids.error} error={error} />
    </div>
  )
}
