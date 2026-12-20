import { Form, Link, useSearchParams, useSubmit } from 'react-router'
import { activeFilter } from '../components/listParams.ts'
import styles from '../components/ListPage.module.css'
import { t } from '../i18n/t.ts'
import { Icon } from '../components/Icon.tsx'

type UserFiltersProps = {
  /** The "waiting for access" view: kept when searching and clearing. */
  waiting: boolean
}

/** Filters as a GET form: searching puts them in the URL and starts again at the first page. */
export function UserFilters({ waiting }: UserFiltersProps) {
  const [searchParams] = useSearchParams()
  const submit = useSubmit()
  const sort = searchParams.get('sort')
  const size = searchParams.get('size')

  return (
    <search aria-label={t('users.filters')}>
      <Form method="get" className={styles.filters}>
        {waiting && <input type="hidden" name="hasAccess" value="false" />}
        {sort && <input type="hidden" name="sort" value={sort} />}
        {size && <input type="hidden" name="size" value={size} />}
        <label>
          {t('users.filter.name')}
          <input type="search" name="name" defaultValue={searchParams.get('name') ?? ''} />
        </label>
        <label>
          {t('users.filter.email')}
          <input type="search" name="email" defaultValue={searchParams.get('email') ?? ''} />
        </label>
        <label>
          {t('users.filter.status')}
          {/* Changing it searches at once (with the name and email as they are typed). */}
          <select
            name="active"
            defaultValue={activeFilter(searchParams)}
            onChange={(event) => submit(event.currentTarget.form)}
          >
            <option value="true">{t('users.filter.activeOnly')}</option>
            <option value="false">{t('users.filter.inactiveOnly')}</option>
            <option value="any">{t('users.filter.any')}</option>
          </select>
        </label>
        <button type="submit">
          <Icon name="search" />
          {t('users.search')}
        </button>
        <Link to={waiting ? '/users?hasAccess=false' : '/users'}>{t('users.clear')}</Link>
      </Form>
    </search>
  )
}
