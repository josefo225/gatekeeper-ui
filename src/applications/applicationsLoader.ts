import type { LoaderFunctionArgs } from 'react-router'
import { api, type Query } from '../api/api.ts'
import type { Page } from '../api/types.ts'
import { activeFilter } from '../components/listParams.ts'
import type { Application } from './types.ts'

/** The query parameters GET /applications knows; the page's URL uses the same names and values. */
const APPLICATIONS_QUERY = ['name', 'active', 'page', 'size', 'sort']

/**
 * The applications page: the URL's filters, sorting and paging, sent as they are (the API
 * checks them). The status filter defaults to open applications (see activeFilter).
 */
export async function applicationsLoader({ request }: LoaderFunctionArgs) {
  const search = new URL(request.url).searchParams
  const active = activeFilter(search)
  const query: Query = {}
  for (const name of APPLICATIONS_QUERY) {
    query[name] = name === 'active' ? (active === 'any' ? null : active) : search.get(name)
  }
  return api.get<Page<Application>>('/applications', { query, signal: request.signal })
}
