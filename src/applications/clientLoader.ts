import type { LoaderFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import type { Client } from './types.ts'

/** The client page: one client of the application. */
export async function clientLoader({ params, request }: LoaderFunctionArgs) {
  const path = `/applications/${encodeURIComponent(params.code ?? '')}/clients/${encodeURIComponent(params.clientId ?? '')}`
  return api.get<Client>(path, { signal: request.signal })
}
