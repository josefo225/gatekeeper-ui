import type { LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { userManager } from '../auth/userManager.ts'
import { loadNames } from '../users/names.ts'
import type { Application, Client } from './types.ts'

/** The application page: the application, its clients and the name of who changed it last. */
export async function applicationLoader({ params, request }: LoaderFunctionArgs) {
  const { signal } = request
  const path = `/applications/${encodeURIComponent(params.code ?? '')}`
  const [application, clients, me] = await Promise.all([
    api.get<Application>(path, { signal }),
    // A plain array, sorted by client id.
    api.get<Client[]>(`${path}/clients`, { signal }),
    userManager.getUser(),
  ])
  const myId = me?.profile.sub ?? null
  return { application, clients, myId, names: await loadNames([application.updatedBy], {}, myId, signal) }
}
