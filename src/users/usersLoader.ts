import type { LoaderFunctionArgs } from 'react-router'
import { api, type Query } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { activeFilter } from '../components/listParams.ts'
import type { User } from './types.ts'

/** The query parameters GET /users knows; the page's URL uses the same names and values. */
const USERS_QUERY = ['name', 'email', 'active', 'hasAccess', 'page', 'size', 'sort']

/**
 * The users page: the URL's filters, sorting and paging, sent as they are (the API checks
 * them). The status filter defaults to active users (see activeFilter).
 */
export async function usersLoader({ request }: LoaderFunctionArgs) {
  const search = new URL(request.url).searchParams
  const query: Query = {}
  const active = activeFilter(search)
  for (const name of USERS_QUERY) {
    query[name] = name === 'active' ? (active === 'any' ? null : active) : search.get(name)
  }
  return api.get<Page<User>>('/users', { query, signal: request.signal })
}
