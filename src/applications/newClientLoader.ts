import type { LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import type { Application } from './types.ts'

/** The register page: the application the client is for (its name, and whether it is closed). */
export async function newClientLoader({ params, request }: LoaderFunctionArgs) {
  return api.get<Application>(`/applications/${encodeURIComponent(params.code ?? '')}`, {
    signal: request.signal,
  })
}
