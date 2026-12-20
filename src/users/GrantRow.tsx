import { useId } from 'react'
import { useFetcher } from 'react-router'
import { ConfirmButton } from '../components/ConfirmButton.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import { formatDateTime } from '../i18n/formatDateTime.ts'
import { t } from '../i18n/t.ts'
import { RolesField } from './RolesField.tsx'
import { rolesFieldError } from './roles.ts'
import type { Grant } from './types.ts'
import type { userAction } from './userAction.ts'
import page from '../components/Page.module.css'
import styles from './UserPage.module.css'

type GrantRowProps = {
  grant: Grant
  userName: string
  /** Who last changed the grant, as the page names them. */
  updatedBy: string
  onRevoke: (applicationCode: string) => void
  revoking: boolean
}

/** One application the user has access to: its roles (edited in a dialog) and a revoke button. */
export function GrantRow({ grant, userName, updatedBy, onRevoke, revoking }: GrantRowProps) {
  const { code, name } = grant.application
  // Keyed: the result stays when the form is renewed after a reload.
  const fetcher = useFetcher<typeof userAction>({ key: `roles-${code}` })
  const result = fetcher.data
  const rolesError = result?.status === 'error' ? rolesFieldError(result.error.fieldErrors) : undefined
  const inputId = useId()
  const errorId = useId()

  return (
    <tr>
      <th scope="row">
        {name} <span className={styles.code}>({code})</span>
      </th>
      <td>
        <div className={styles.rolesForm}>
          <label htmlFor={inputId} className={styles.visuallyHidden}>
            {t('access.roles.label', { application: name })}
          </label>
          {/* Saving the dialog sends the roles. A new version (saved here or elsewhere) renews
              the field with the roles as they are now. */}
          <RolesField
            key={grant.version}
            id={inputId}
            initialRoles={grant.roles}
            title={t('access.roles.label', { application: name })}
            editLabel={t('access.roles.edit', { application: name })}
            invalid={rolesError !== undefined}
            describedBy={rolesError ? errorId : undefined}
            disabled={fetcher.state !== 'idle'}
            onSave={(roles) =>
              fetcher.submit(
                {
                  intent: 'changeRoles',
                  applicationCode: code,
                  version: String(grant.version),
                  roles: roles.join(', '),
                },
                { method: 'post' },
              )
            }
          />
        </div>
        <FieldError id={errorId} error={rolesError} />
        {result?.status === 'error' && <ErrorMessage error={result.error} />}
        {result?.status === 'saved' && <output className={page.saved}>{t('access.roles.saved')}</output>}
      </td>
      <td>
        <time dateTime={grant.createdAt}>{formatDateTime(grant.createdAt)}</time>
      </td>
      <td>{t('user.changedBy', { date: formatDateTime(grant.updatedAt), who: updatedBy })}</td>
      <td>
        <ConfirmButton
          label={t('access.revoke')}
          icon="trash"
          title={t('access.revoke.title', { application: name })}
          message={t('access.revoke.text', { name: userName, application: name })}
          confirmLabel={t('access.revoke')}
          disabled={revoking}
          onConfirm={() => onRevoke(code)}
        />
      </td>
    </tr>
  )
}
