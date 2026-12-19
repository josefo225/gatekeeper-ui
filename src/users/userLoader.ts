import type { LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import type { Application } from '../applications/types.ts'
import { userManager } from '../auth/userManager.ts'
import type { User } from './types.ts'

/** Who changed something: "system" or a user id. */
export const SYSTEM = 'system'

/**
 * The user detail page: the user, the open applications to grant (100 is the API's largest page)
 * and the names behind every "updated by" id.
 */
export async function userLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const [user, applications, me] = await Promise.all([
    api.get<User>(`/users/${encodeURIComponent(params.id ?? '')}`, { signal }),
    api.get<Page<Application>>('/applications', { query: { active: true, size: 100, sort: 'name' }, signal }),
    userManager.getUser(),
  ])
  const myId = me?.profile.sub ?? null
  return {
    user,
    openApplications: applications.content,
    myId,
    names: await loadNames(user, myId, signal),
  }
}

/** The names of the admins who changed the user or their grants; an id that fails stays an id. */
async function loadNames(user: User, myId: string | null, signal: AbortSignal) {
  const names: Record<string, string> = { [user.id]: user.name }
  const ids = new Set([user.updatedBy, ...user.access.map((grant) => grant.updatedBy)])
  const unknown = [...ids].filter((id) => id !== SYSTEM && id !== myId && !(id in names))
  const found = await Promise.all(
    unknown.map((id) =>
      api
        .get<User>(`/users/${encodeURIComponent(id)}`, { signal })
        .then((admin): [string, string] => [id, admin.name])
        .catch(() => null),
    ),
  )
  for (const entry of found) {
    if (entry) {
      names[entry[0]] = entry[1]
    }
  }
  return names
}
