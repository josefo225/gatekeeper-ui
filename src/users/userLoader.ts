import type { LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import type { Application } from '../applications/types.ts'
import { userManager } from '../auth/userManager.ts'
import { loadNames } from './names.ts'
import type { User } from './types.ts'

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
  const updatedBy = [user.updatedBy, ...user.access.map((grant) => grant.updatedBy)]
  return {
    user,
    openApplications: applications.content,
    myId,
    names: await loadNames(updatedBy, { [user.id]: user.name }, myId, signal),
  }
}
