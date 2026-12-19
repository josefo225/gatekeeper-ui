import { Link, useLocation, useSearchParams } from 'react-router'
import { backState } from '../components/backTo.ts'
import { formatDateTime } from '../i18n/formatDateTime.ts'
import { t } from '../i18n/t.ts'
import { currentSort, withParams } from './listParams.ts'
import type { User } from './types.ts'
import styles from './UsersPage.module.css'

type UserTableProps = {
  users: User[]
  /** The page's heading, which names the table for screen readers. */
  title: string
}

export function UserTable({ users, title }: UserTableProps) {
  const location = useLocation()
  return (
    <table aria-label={title}>
      <thead>
        <tr>
          <SortHeader property="name" label={t('users.column.name')} />
          <SortHeader property="email" label={t('users.column.email')} />
          <th scope="col">{t('users.column.status')}</th>
          <th scope="col">{t('users.column.applications')}</th>
          <th scope="col">{t('users.column.mustChangePassword')}</th>
          <SortHeader property="createdAt" label={t('users.column.created')} />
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
                t('users.active')
              ) : (
                <span className={styles.inactive}>{t('users.inactive')}</span>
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
            <td>{user.passwordChangeRequired ? t('users.yes') : ''}</td>
            <td>
              <time dateTime={user.createdAt}>{formatDateTime(user.createdAt)}</time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

type SortHeaderProps = {
  property: string
  label: string
}

/** A column header that sorts by its property; a second click reverses the order. */
function SortHeader({ property, label }: SortHeaderProps) {
  const [searchParams] = useSearchParams()
  const sort = currentSort(searchParams, 'name')
  const sorted = sort.property === property
  const next = sorted && sort.direction === 'asc' ? 'desc' : 'asc'

  return (
    <th scope="col" aria-sort={sorted ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}>
      <Link to={withParams(searchParams, { sort: `${property},${next}`, page: null })}>
        {label}
        {sorted && <span aria-hidden="true">{sort.direction === 'asc' ? ' ▲' : ' ▼'}</span>}
      </Link>
    </th>
  )
}
