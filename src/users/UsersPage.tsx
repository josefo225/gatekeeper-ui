import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { backState } from '../components/backTo.ts'
import { EmptyState } from '../components/EmptyState.tsx'
import { activeFilter } from '../components/listParams.ts'
import listStyles from '../components/ListPage.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { UserFilters } from './UserFilters.tsx'
import { UserTable } from './UserTable.tsx'
import type { usersLoader } from './usersLoader.ts'
import styles from './UsersPage.module.css'
import page from '../components/Page.module.css'
import { Icon } from '../components/Icon.tsx'

/** The users: all of them or those waiting for access, filtered, sorted and paged by the URL. */
export function UsersPage() {
  const users = useLoaderData<typeof usersLoader>()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const waiting = searchParams.get('hasAccess') === 'false'
  // The default status (active only) is not a filter the admin chose.
  const filtered =
    Boolean(searchParams.get('name') || searchParams.get('email')) || activeFilter(searchParams) !== 'true'
  const title = waiting ? t('users.waiting.title') : t('users.title')

  return (
    <>
      <title>{pageTitle(title)}</title>
      <div className={listStyles.titleRow}>
        <h1>{title}</h1>
        <Link to="/users/new" state={backState(location)} className={page.actionLink}>
          <Icon name="plus" />
          {t('users.new')}
        </Link>
      </div>
      <nav aria-label={t('users.views')} className={styles.views}>
        <Link to="/users" aria-current={waiting ? undefined : 'page'}>
          {t('users.view.all')}
        </Link>
        <Link to="/users?hasAccess=false" aria-current={waiting ? 'page' : undefined}>
          {t('users.view.waiting')}
        </Link>
      </nav>
      {/* A new URL (search, clear, view) resets the form to its values. */}
      <UserFilters key={searchParams.toString()} waiting={waiting} />
      {users.content.length > 0 ? (
        <UserTable users={users.content} title={title} />
      ) : (
        <EmptyState text={waiting && !filtered ? t('users.empty.waiting') : t('users.empty.filtered')} />
      )}
      <Pagination page={users.page} />
    </>
  )
}
