import { t } from '../i18n/t.ts'

// TEMPORARY: placeholder so the navigation works; the "Applications" feature replaces it.
export function ApplicationsPage() {
  return (
    <>
      <h1>{t('applications.title')}</h1>
      <p>{t('app.notBuilt')}</p>
    </>
  )
}
