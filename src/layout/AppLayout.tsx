import { Link, NavLink, Outlet, useLoaderData, useNavigation } from 'react-router'
import { LoggedOutPage } from '../auth/LoggedOutPage.tsx'
import { LogoutButton } from '../auth/LogoutButton.tsx'
import { NotAdminPage } from '../auth/NotAdminPage.tsx'
import { useAuthUser } from '../auth/useAuthUser.ts'
import { hasAdminRole } from '../auth/userManager.ts'
import { Icon } from '../components/Icon.tsx'
import { t } from '../i18n/t.ts'
import styles from './AppLayout.module.css'
import type { layoutLoader } from './layoutLoader.ts'
import { ThemeToggle } from './ThemeToggle.tsx'

/** The frame of every page that needs a logged-in admin: header, navigation and <main>. */
export function AppLayout() {
  const user = useAuthUser()
  const { waitingCount } = useLoaderData<typeof layoutLoader>()
  const navigation = useNavigation()

  if (!user) {
    return <LoggedOutPage />
  }
  const email = user.profile.email ?? user.profile.sub
  if (!hasAdminRole(user)) {
    return <NotAdminPage email={email} />
  }

  return (
    <>
      <a href="#main" className={styles.skipLink}>
        {t('nav.skip')}
      </a>
      <header className={styles.header}>
        <span className={styles.appName}>
          <Icon name="gate" size={24} />
          {t('app.name')}
        </span>
        <nav aria-label={t('nav.label')} className={styles.nav}>
          <NavLink to="/users" className={navLinkClass}>
            <Icon name="users" />
            {t('nav.users')}
          </NavLink>
          <NavLink to="/applications" className={navLinkClass}>
            <Icon name="applications" />
            {t('nav.applications')}
          </NavLink>
          {waitingCount !== null && (
            <Link to="/users?hasAccess=false" className={styles.navLink}>
              <Icon name="waiting" />
              {t('nav.waiting', { count: waitingCount })}
            </Link>
          )}
        </nav>
        <div className={styles.account}>
          <ThemeToggle />
          <span className={styles.user}>{user.profile.name ?? email}</span>
          <LogoutButton />
        </div>
      </header>
      {/* Announced by screen readers; the current page stays visible while the next one loads. */}
      <output className={styles.loading}>{navigation.state === 'loading' ? t('app.loading') : ''}</output>
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  )
}

function navLinkClass({ isActive }: { isActive: boolean }) {
  return isActive ? `${styles.navLink} ${styles.active}` : styles.navLink
}
