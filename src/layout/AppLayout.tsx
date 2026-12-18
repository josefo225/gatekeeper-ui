import { Outlet } from 'react-router'
import { LoggedOutPage } from '../auth/LoggedOutPage.tsx'
import { LogoutButton } from '../auth/LogoutButton.tsx'
import { NotAdminPage } from '../auth/NotAdminPage.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { hasAdminRole } from '../auth/userManager.ts'
import { t } from '../i18n/t.ts'
import styles from './AppLayout.module.css'

/** The frame of every page that needs a logged-in admin. */
export function AppLayout() {
  const user = useAuthUser()

  if (!user) {
    return <LoggedOutPage />
  }
  const email = user.profile.email ?? user.profile.sub
  if (!hasAdminRole(user)) {
    return <NotAdminPage email={email} />
  }

  return (
    <>
      <header className={styles.header}>
        <span className={styles.appName}>{t('app.name')}</span>
        <span>{user.profile.name ?? email}</span>
        <LogoutButton />
      </header>
      <Outlet />
    </>
  )
}
