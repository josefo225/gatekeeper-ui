import type { ApiFieldError } from '../api/ApiError.ts'

/** What the client forms send for name, URIs and scopes (the client id only when registering). */
export type ClientBody = {
  name: string
  redirectUris: string[]
  postLogoutRedirectUris: string[]
  scopes: string[]
}

/** The URIs typed one per line; empty lines are dropped (the API checks the rest). */
export function parseUris(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((uri) => uri.trim())
    .filter((uri) => uri !== '')
}

/** The body of a client form (see ClientFields): `scopes` holds `openid` and the checked ones. */
export function clientBody(form: FormData): ClientBody {
  return {
    name: String(form.get('name') ?? ''),
    redirectUris: parseUris(String(form.get('redirectUris') ?? '')),
    postLogoutRedirectUris: parseUris(String(form.get('postLogoutRedirectUris') ?? '')),
    scopes: form.getAll('scopes').map(String),
  }
}

/** Whether two bodies say the same (the API sorts the lists, so the order doesn't matter). */
export function sameClientBody(a: ClientBody, b: ClientBody): boolean {
  const key = (body: ClientBody) =>
    JSON.stringify([
      body.name,
      body.redirectUris.toSorted(),
      body.postLogoutRedirectUris.toSorted(),
      body.scopes.toSorted(),
    ])
  return key(a) === key(b)
}

/** The API's error for a list field: on the list (`redirectUris`) or on one item (`redirectUris[1]`). */
export function listFieldError(
  fieldErrors: Record<string, ApiFieldError>,
  name: string,
): ApiFieldError | undefined {
  return fieldErrors[name] ?? Object.entries(fieldErrors).find(([field]) => field.startsWith(`${name}[`))?.[1]
}
