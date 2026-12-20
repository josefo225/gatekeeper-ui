import { Link, useLoaderData, useLocation, useSearchParams } from 'react-router'
import { backState } from '../components/backTo.ts'
import { EmptyState } from '../components/EmptyState.tsx'
import listStyles from '../components/ListPage.module.css'
import { Pagination } from '../components/Pagination.tsx'
import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'
import { ApplicationFilters } from './ApplicationFilters.tsx'
import type { applicationsLoader } from './applicationsLoader.ts'
import { ApplicationTable } from './ApplicationTable.tsx'
import page from '../components/Page.module.css'
import { Icon } from '../components/Icon.tsx'

/** The applications, filtered, sorted and paged by the URL. */
export function ApplicationsPage() {
  const applications = useLoaderData<typeof applicationsLoader>()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const title = t('applications.title')

  return (
    <>
      <title>{pageTitle(title)}</title>
      <div className={listStyles.titleRow}>
        <h1>{title}</h1>
        <Link to="/applications/new" state={backState(location)} className={page.actionLink}>
          <Icon name="plus" />
          {t('applications.new')}
        </Link>
      </div>
      {/* A new URL (search, clear) resets the form to its values. */}
      <ApplicationFilters key={searchParams.toString()} />
      {applications.content.length > 0 ? (
        <ApplicationTable applications={applications.content} title={title} />
      ) : (
        <EmptyState text={t('applications.empty')} />
      )}
      <Pagination page={applications.page} />
    </>
  )
}
