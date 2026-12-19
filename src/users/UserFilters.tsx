import { Form, Link, useSearchParams } from 'react-router'
import { t } from '../i18n/t.ts'
import styles from './UsersPage.module.css'

type UserFiltersProps = {
  /** The "waiting for access" view: kept when searching and clearing. */
  waiting: boolean
}

/** Filters as a GET form: searching puts them in the URL and starts again at the first page. */
export function UserFilters({ waiting }: UserFiltersProps) {
  const [searchParams] = useSearchParams()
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
          <select name="active" defaultValue={searchParams.get('active') ?? ''}>
            <option value="">{t('users.filter.any')}</option>
            <option value="true">{t('users.active')}</option>
            <option value="false">{t('users.inactive')}</option>
          </select>
        </label>
        <button type="submit">{t('users.search')}</button>
        <Link to={waiting ? '/users?hasAccess=false' : '/users'}>{t('users.clear')}</Link>
      </Form>
    </search>
  )
}
