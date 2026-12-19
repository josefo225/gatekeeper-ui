import { useEffect, useRef } from 'react'
import { useFetcher, useLoaderData, useSearchParams } from 'react-router'
import { BackLink } from '../components/BackLink.tsx'
import { ErrorMessage } from '../components/ErrorMessage.tsx'
import { formatDateTime } from '../i18n/formatDateTime.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { GrantAccessForm } from './GrantAccessForm.tsx'
import { GrantRow } from './GrantRow.tsx'
import { PasswordResetForm } from './PasswordResetForm.tsx'
import { UserActiveForm } from './UserActiveForm.tsx'
import { UserEditForm } from './UserEditForm.tsx'
import type { userAction } from './userAction.ts'
import { SYSTEM, type userLoader } from './userLoader.ts'
import styles from './UserPage.module.css'

/** One user: details, name and email, access to each application, password and, last, deactivate / reactivate. */
export function UserPage() {
  const { user, openApplications, myId, names } = useLoaderData<typeof userLoader>()
  const [searchParams] = useSearchParams()
  const revoke = useFetcher<typeof userAction>({ key: `revoke-${user.id}` })
  const accessHeading = useRef<HTMLHeadingElement>(null)
  const revoked =
    revoke.data?.status === 'saved' && typeof revoke.data.data === 'string' ? revoke.data.data : null

  // The revoked row (and the focused button with it) is gone: move the focus to its section.
  useEffect(() => {
    if (revoked) {
      accessHeading.current?.focus()
    }
  }, [revoked])

  const who = (id: string) => {
    if (id === SYSTEM) return t('user.by.system')
    if (id === myId) return t('user.by.you')
    return names[id] ?? id
  }
  const granted = new Set(user.access.map((grant) => grant.application.code))
  const grantable = openApplications.filter((application) => !granted.has(application.code))

  return (
    <>
      <title>{pageTitle(user.name, t('users.title'))}</title>
      <BackLink to="/users" label={t('users.back')} />
      <h1>
        {user.name}
        {!user.active && ' '}
        {!user.active && <span className={styles.inactiveTag}>{t('user.inactiveTag')}</span>}
      </h1>
      {/* After creating the user (see newUserAction). */}
      {searchParams.has('created') && (
        <output className={styles.saved}>{t('user.createdMessage', { name: user.name })}</output>
      )}
      <dl className={styles.details}>
        <dt>{t('user.email')}</dt>
        <dd>{user.email}</dd>
        <dt>{t('user.status')}</dt>
        <dd>{user.active ? t('users.active') : t('users.inactive')}</dd>
        <dt>{t('user.mustChangePassword')}</dt>
        <dd>
          {user.passwordChangeRequired ? t('user.mustChangePassword.yes') : t('user.mustChangePassword.no')}
        </dd>
        <dt>{t('user.created')}</dt>
        <dd>
          <time dateTime={user.createdAt}>{formatDateTime(user.createdAt)}</time>
        </dd>
        <dt>{t('user.updated')}</dt>
        <dd>{t('user.changedBy', { date: formatDateTime(user.updatedAt), who: who(user.updatedBy) })}</dd>
      </dl>

      <UserEditForm user={user} />

      <section aria-labelledby={`${user.id}-access`}>
        <h2 id={`${user.id}-access`} ref={accessHeading} tabIndex={-1}>
          {t('access.title')}
        </h2>
        {revoke.data?.status === 'error' && <ErrorMessage error={revoke.data.error} />}
        {revoked && <output className={styles.saved}>{t('access.revoked', { application: revoked })}</output>}
        {user.access.length === 0 ? (
          <p className={styles.hint}>{t('access.none')}</p>
        ) : (
          <table aria-labelledby={`${user.id}-access`}>
            <thead>
              <tr>
                <th scope="col">{t('access.column.application')}</th>
                <th scope="col">{t('access.column.roles')}</th>
                <th scope="col">{t('access.column.granted')}</th>
                <th scope="col">{t('access.column.updated')}</th>
                <th scope="col">{t('access.column.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {user.access.map((grant) => (
                <GrantRow
                  key={grant.application.code}
                  grant={grant}
                  userName={user.name}
                  updatedBy={who(grant.updatedBy)}
                  revoking={revoke.state !== 'idle'}
                  onRevoke={(applicationCode) =>
                    revoke.submit({ intent: 'revoke', applicationCode }, { method: 'post' })
                  }
                />
              ))}
            </tbody>
          </table>
        )}
      </section>

      <GrantAccessForm userId={user.id} applications={grantable} />

      <PasswordResetForm user={user} />

      {/* Last: the action that takes the user's access away. */}
      <section aria-labelledby={`${user.id}-status`}>
        <h2 id={`${user.id}-status`}>{t('user.statusTitle')}</h2>
        <UserActiveForm user={user} isMe={user.id === myId} />
      </section>
    </>
  )
}
