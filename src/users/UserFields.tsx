import { useId } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { FieldError } from '../components/FieldError.tsx'
import { t } from '../i18n/t.ts'
import page from '../components/Page.module.css'

type UserFieldsProps = {
  /** The API's field errors (`email`, `name`). */
  errors: Record<string, ApiFieldError>
  /** The current values when editing; empty for a new user. */
  initial?: { email: string; name: string }
}

/** A user's email and name, with the API's limits. */
export function UserFields({ errors, initial }: UserFieldsProps) {
  const ids = { email: useId(), name: useId(), emailError: useId(), nameError: useId() }

  return (
    <>
      <div className={page.field}>
        <label htmlFor={ids.email}>{t('user.email')}</label>
        <input
          id={ids.email}
          name="email"
          type="email"
          autoComplete="off"
          required
          maxLength={254}
          defaultValue={initial?.email}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? ids.emailError : undefined}
        />
        <FieldError id={ids.emailError} error={errors.email} />
      </div>
      <div className={page.field}>
        <label htmlFor={ids.name}>{t('user.name')}</label>
        <input
          id={ids.name}
          name="name"
          autoComplete="off"
          required
          maxLength={100}
          defaultValue={initial?.name}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? ids.nameError : undefined}
        />
        <FieldError id={ids.nameError} error={errors.name} />
      </div>
    </>
  )
}
