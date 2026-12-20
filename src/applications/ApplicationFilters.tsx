import { Form, Link, useSearchParams, useSubmit } from 'react-router'
import { activeFilter } from '../components/listParams.ts'
import styles from '../components/ListPage.module.css'
import { t } from '../i18n/t.ts'
import { Icon } from '../components/Icon.tsx'

/** Filters as a GET form: searching puts them in the URL and starts again at the first page. */
export function ApplicationFilters() {
  const [searchParams] = useSearchParams()
  const submit = useSubmit()
  const sort = searchParams.get('sort')
  const size = searchParams.get('size')

  return (
    <search aria-label={t('applications.filters')}>
      <Form method="get" className={styles.filters}>
        {sort && <input type="hidden" name="sort" value={sort} />}
        {size && <input type="hidden" name="size" value={size} />}
        <label>
          {t('applications.filter.name')}
          <input type="search" name="name" defaultValue={searchParams.get('name') ?? ''} />
        </label>
        <label>
          {t('applications.filter.status')}
          {/* Changing it searches at once (with the name as it is typed). */}
          <select
            name="active"
            defaultValue={activeFilter(searchParams)}
            onChange={(event) => submit(event.currentTarget.form)}
          >
            <option value="true">{t('applications.filter.openOnly')}</option>
            <option value="false">{t('applications.filter.closedOnly')}</option>
            <option value="any">{t('applications.filter.any')}</option>
          </select>
        </label>
        <button type="submit">
          <Icon name="search" />
          {t('applications.search')}
        </button>
        <Link to="/applications">{t('applications.clear')}</Link>
      </Form>
    </search>
  )
}
