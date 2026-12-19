import type { LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { hasAdminRole, userManager } from '../auth/userManager.ts'

/**
 * The layout's data: how many active users wait for access. Reloaded by the router after every
 * action, so the count follows grants on its own.
 */
export async function layoutLoader({ request }: LoaderFunctionArgs) {
  const user = await userManager.getUser()
  if (!user || !hasAdminRole(user)) {
    // The layout shows "not an admin": the API would only answer 403.
    return { waitingCount: null }
  }
  const waiting = await api.get<Page<unknown>>('/users', {
    // Active users only, as the list this count links to shows by default.
    query: { hasAccess: false, active: true, size: 1 },
    signal: request.signal,
  })
  return { waitingCount: waiting.page.totalElements }
}
