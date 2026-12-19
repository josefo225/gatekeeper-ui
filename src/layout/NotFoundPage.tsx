import { Link } from 'react-router'
import { t } from '../i18n/t.ts'

/** Any address without a page, shown inside the layout (header and navigation stay). */
export function NotFoundPage() {
  return (
    <>
      <h1>{t('error.notFound.title')}</h1>
      <p>{t('error.notFound.text')}</p>
      <Link to="/">{t('error.home')}</Link>
    </>
  )
}
