import { t } from '../i18n/t.ts'

// TEMPORARY: placeholder so the navigation works; the "Users list" feature replaces it.
export function UsersPage() {
  return (
    <>
      <h1>{t('users.title')}</h1>
      <p>{t('app.notBuilt')}</p>
    </>
  )
}
