import { useId } from 'react'
import { useFetcher } from 'react-router'
import type { Application } from '../applications/types.ts'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { FieldError } from '../components/FieldError.tsx'
import { t } from '../i18n/t.ts'
import { RolesField } from './RolesField.tsx'
import { rolesFieldError } from './roles.ts'
import type { userAction } from './userAction.ts'
import page from '../components/Page.module.css'
import { Icon } from '../components/Icon.tsx'
import styles from './UserPage.module.css'

type GrantAccessFormProps = {
  userId: string
  /** The open applications the user has no access to yet. */
  applications: Application[]
}

/** Gives the user access to an application with their roles there. */
export function GrantAccessForm({ userId, applications }: GrantAccessFormProps) {
  const fetcher = useFetcher<typeof userAction>({ key: `grant-${userId}` })
  const result = fetcher.data
  const errors = result?.status === 'error' ? result.error.fieldErrors : {}
  const applicationError = errors.applicationCode
  const rolesError = rolesFieldError(errors)
  const ids = {
    application: useId(),
    roles: useId(),
    applicationError: useId(),
    rolesError: useId(),
  }

  return (
    <section aria-labelledby={`${userId}-grant`} className={page.card}>
      <h2 id={`${userId}-grant`}>
        <Icon name="plus" />
        {t('access.grant.title')}
      </h2>
      {applications.length === 0 ? (
        <p className={page.hint}>{t('access.grant.none')}</p>
      ) : (
        // A new list of applications (after a grant) starts with an empty form.
        <fetcher.Form method="post" key={applications.length} className={page.inlineForm}>
          <input type="hidden" name="intent" value="grant" />
          <div className={page.field}>
            <label htmlFor={ids.application}>{t('access.grant.application')}</label>
            <select
              id={ids.application}
              name="applicationCode"
              required
              defaultValue=""
              aria-invalid={applicationError ? true : undefined}
              aria-describedby={applicationError ? ids.applicationError : undefined}
            >
              <option value="" disabled>
                {t('access.grant.choose')}
              </option>
              {applications.map((application) => (
                <option key={application.code} value={application.code}>
                  {application.name} ({application.code})
                </option>
              ))}
            </select>
            <FieldError id={ids.applicationError} error={applicationError} />
          </div>
          <div className={page.field}>
            <label htmlFor={ids.roles}>{t('access.grant.roles')}</label>
            <div className={styles.rolesForm}>
              <RolesField
                id={ids.roles}
                initialRoles={[]}
                title={t('access.grant.roles')}
                editLabel={t('access.grant.editRoles')}
                invalid={rolesError !== undefined}
                describedBy={rolesError ? ids.rolesError : undefined}
              />
            </div>
            <FieldError id={ids.rolesError} error={rolesError} />
          </div>
          <button type="submit" disabled={fetcher.state !== 'idle'}>
            <Icon name="plus" />
            {t('access.grant.submit')}
          </button>
        </fetcher.Form>
      )}
      {result?.status === 'error' && <ErrorMessage error={result.error} />}
      {result?.status === 'saved' && typeof result.data === 'object' && 'application' in result.data && (
        <output className={page.saved}>
          {t('access.granted', { application: result.data.application.name })}
        </output>
      )}
    </section>
  )
}
