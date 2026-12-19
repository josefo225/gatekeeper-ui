import type { ApiFieldError } from '../api/ApiError.ts'

/** The roles typed in one field, comma-separated ("USER, OWNER"); the API trims and dedups too. */
export function parseRoles(text: string): string[] {
  return text
    .split(',')
    .map((role) => role.trim())
    .filter((role) => role !== '')
}

/** The API's error for the roles: on the list (`roles`) or on one role (`roles[2]`). */
export function rolesFieldError(fieldErrors: Record<string, ApiFieldError>): ApiFieldError | undefined {
  return fieldErrors.roles ?? Object.entries(fieldErrors).find(([field]) => field.startsWith('roles['))?.[1]
}
