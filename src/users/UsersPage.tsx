import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import type { Page } from '../api/types.ts'
import { backState } from '../components/backTo.ts'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { activeFilter, withParams } from './listParams.ts'
import { UserFilters } from './UserFilters.tsx'
import { UserTable } from './UserTable.tsx'
import type { usersLoader } from './usersLoader.ts'
import styles from './UsersPage.module.css'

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
      <div className={styles.titleRow}>
        <h1>{title}</h1>
        <Link to="/users/new" state={backState(location)}>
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
        <p className={styles.empty}>
          {waiting && !filtered ? t('users.empty.waiting') : t('users.empty.filtered')}
        </p>
      )}
      <Pagination page={users.page} />
    </>
  )
}

type PaginationProps = {
  page: Page<unknown>['page']
}

function Pagination({ page }: PaginationProps) {
  const [searchParams] = useSearchParams()
  if (page.totalElements === 0) {
    return null
  }
  return (
    <nav aria-label={t('pagination.label')} className={styles.pagination}>
      <span>
        {t('pagination.status', {
          page: page.number + 1,
          pages: page.totalPages,
          total: page.totalElements,
        })}
      </span>
      {page.number > 0 && (
        <Link to={withParams(searchParams, { page: String(page.number - 1) })}>
          {t('pagination.previous')}
        </Link>
      )}
      {page.number + 1 < page.totalPages && (
        <Link to={withParams(searchParams, { page: String(page.number + 1) })}>{t('pagination.next')}</Link>
      )}
    </nav>
  )
}
