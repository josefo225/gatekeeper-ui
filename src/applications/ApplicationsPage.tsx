import { t } from '../i18n/t.ts'
import { pageTitle } from '../layout/pageTitle.ts'

// TEMPORARY: placeholder so the navigation works; the "Applications" feature replaces it.
export function ApplicationsPage() {
  return (
    <>
      <title>{pageTitle(t('applications.title'))}</title>
      <h1>{t('applications.title')}</h1>
      <p>{t('app.notBuilt')}</p>
    </>
  )
}
