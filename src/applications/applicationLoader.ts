import type { LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { userManager } from '../auth/userManager.ts'
import { loadNames } from '../users/names.ts'
import type { Application } from './types.ts'

/** The application page: the application and the name of who changed it last. */
export async function applicationLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const [application, me] = await Promise.all([
    api.get<Application>(`/applications/${encodeURIComponent(params.code ?? '')}`, { signal }),
    userManager.getUser(),
  ])
  const myId = me?.profile.sub ?? null
  return { application, myId, names: await loadNames([application.updatedBy], {}, myId, signal) }
}
