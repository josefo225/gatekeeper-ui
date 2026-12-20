import { useId } from 'react'
import type { ApiFieldError } from '../api/ApiError.ts'
import { FieldError } from '../components/FieldError.tsx'
import { t } from '../i18n/t.ts'
import page from '../components/Page.module.css'
import styles from './ApplicationPage.module.css'
import { listFieldError } from './clientForm.ts'
import type { Client } from './types.ts'

type ClientFieldsProps = {
  /** The API's field errors. */
  errors: Record<string, ApiFieldError>
  /** The client's values when editing; a new client starts empty, with every scope. */
  initial?: Pick<Client, 'name' | 'redirectUris' | 'postLogoutRedirectUris' | 'scopes'>
}

/** A client's name, redirect URIs (one per line), post-logout URIs and scopes; read with clientBody. */
export function ClientFields({ errors, initial }: ClientFieldsProps) {
  const ids = {
    name: useId(),
    nameError: useId(),
    redirect: useId(),
    redirectError: useId(),
    postLogout: useId(),
    postLogoutError: useId(),
    uriHint: useId(),
    scopesError: useId(),
  }
  const nameError = errors.name
  const redirectError = listFieldError(errors, 'redirectUris')
  const postLogoutError = listFieldError(errors, 'postLogoutRedirectUris')
  const scopesError = listFieldError(errors, 'scopes')
  const hasScope = (scope: 'profile' | 'email') => initial?.scopes.includes(scope) ?? true

  return (
    <>
      <div className={page.field}>
        <label htmlFor={ids.name}>{t('client.name')}</label>
        <input
          id={ids.name}
          name="name"
          autoComplete="off"
          required
          maxLength={200}
          defaultValue={initial?.name}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? ids.nameError : undefined}
        />
        <FieldError id={ids.nameError} error={nameError} />
      </div>
      <p id={ids.uriHint} className={page.hint}>
        {t('client.uriHint')}
      </p>
      <div className={page.field}>
        <label htmlFor={ids.redirect}>{t('client.redirectUris')}</label>
        <textarea
          id={ids.redirect}
          name="redirectUris"
          rows={3}
          required
          spellCheck={false}
          className={styles.uris}
          defaultValue={initial?.redirectUris.join('\n')}
          aria-invalid={redirectError ? true : undefined}
          aria-describedby={redirectError ? `${ids.uriHint} ${ids.redirectError}` : ids.uriHint}
        />
        <FieldError id={ids.redirectError} error={redirectError} />
      </div>
      <div className={page.field}>
        <label htmlFor={ids.postLogout}>{t('client.postLogoutRedirectUris')}</label>
        <textarea
          id={ids.postLogout}
          name="postLogoutRedirectUris"
          rows={2}
          spellCheck={false}
          className={styles.uris}
          defaultValue={initial?.postLogoutRedirectUris.join('\n')}
          aria-invalid={postLogoutError ? true : undefined}
          aria-describedby={postLogoutError ? `${ids.uriHint} ${ids.postLogoutError}` : ids.uriHint}
        />
        <FieldError id={ids.postLogoutError} error={postLogoutError} />
      </div>
      <fieldset
        className={styles.scopes}
        aria-invalid={scopesError ? true : undefined}
        aria-describedby={scopesError ? ids.scopesError : undefined}
      >
        <legend>{t('client.scopes')}</legend>
        {/* openid is required: always sent, shown checked and fixed. */}
        <input type="hidden" name="scopes" value="openid" />
        <label>
          <input type="checkbox" checked disabled readOnly /> openid
        </label>
        <label>
          <input type="checkbox" name="scopes" value="profile" defaultChecked={hasScope('profile')} /> profile
        </label>
        <label>
          <input type="checkbox" name="scopes" value="email" defaultChecked={hasScope('email')} /> email
        </label>
        <FieldError id={ids.scopesError} error={scopesError} />
      </fieldset>
    </>
  )
}
