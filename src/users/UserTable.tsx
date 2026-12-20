import { Link, useLocation } from 'react-router'
import { Badge } from '../components/Badge.tsx'
import { backState } from '../components/backTo.ts'
import { SortHeader } from '../components/SortHeader.tsx'
import { formatDateTime } from '../i18n/formatDateTime.ts'
import { t } from '../i18n/t.ts'
import type { User } from './types.ts'
import styles from './UsersPage.module.css'

type UserTableProps = {
  users: User[]
  /** The page's heading, which names the table for screen readers. */
  title: string
}

/** The API's default sort for users. */
const DEFAULT_SORT = 'name'

export function UserTable({ users, title }: UserTableProps) {
  const location = useLocation()
  return (
    <table aria-label={title}>
      <thead>
        <tr>
          <SortHeader property="name" label={t('users.column.name')} defaultProperty={DEFAULT_SORT} />
          <SortHeader property="email" label={t('users.column.email')} defaultProperty={DEFAULT_SORT} />
          <th scope="col">{t('users.column.status')}</th>
          <th scope="col">{t('users.column.applications')}</th>
          <th scope="col">{t('users.column.mustChangePassword')}</th>
          <SortHeader property="createdAt" label={t('users.column.created')} defaultProperty={DEFAULT_SORT} />
        </tr>
      </thead>
      <tbody>
        {users.map((user) => (
          <tr key={user.id}>
            <td>
              <Link to={`/users/${user.id}`} state={backState(location)}>
                {user.name}
              </Link>
            </td>
            <td>{user.email}</td>
            <td>
              {user.active ? (
                <Badge tone="success">{t('users.active')}</Badge>
              ) : (
                <Badge tone="neutral">{t('users.inactive')}</Badge>
              )}
            </td>
            <td>
              {user.access.length > 0 ? (
                <ul className={styles.grants}>
                  {user.access.map((grant) => (
                    <li key={grant.application.code}>
                      {grant.application.name}: {grant.roles.join(', ')}
                    </li>
                  ))}
                </ul>
              ) : (
                t('users.noAccess')
              )}
            </td>
            <td>{user.passwordChangeRequired && <Badge tone="warning">{t('users.yes')}</Badge>}</td>
            <td>
              <time dateTime={user.createdAt}>{formatDateTime(user.createdAt)}</time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
