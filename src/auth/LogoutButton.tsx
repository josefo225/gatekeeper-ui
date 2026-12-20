import { useState } from 'react'
import { t } from '../i18n/t.ts'
import { logout } from './userManager.ts'
import { Icon } from '../components/Icon.tsx'

export function LogoutButton() {
  const [status, setStatus] = useState<'idle' | 'leaving'>('idle')

  async function handleClick() {
    setStatus('leaving')
    try {
      await logout()
    } catch (error) {
      console.error('Logout failed', error)
      setStatus('idle')
    }
  }

  return (
    <button type="button" onClick={() => void handleClick()} disabled={status === 'leaving'}>
      <Icon name="logout" />
      {t('auth.logout')}
    </button>
  )
}
