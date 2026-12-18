import { t } from '../i18n/t.ts'
import { LogoutButton } from './LogoutButton.tsx'

type NotAdminPageProps = {
  email: string
}

/** Only for display: the API refuses every admin call without the ADMIN role anyway (403). */
export function NotAdminPage({ email }: NotAdminPageProps) {
  return (
    <main>
      <h1>{t('auth.notAdmin.title')}</h1>
      <p>{t('auth.notAdmin.text', { email })}</p>
      <LogoutButton />
    </main>
  )
}
