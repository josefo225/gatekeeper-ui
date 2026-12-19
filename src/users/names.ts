import { api } from '../api/api.ts'
import { t } from '../i18n/t.ts'
import type { User } from './types.ts'

/** Who changed something: "system" or a user id. */
const SYSTEM = 'system'

/**
 * The names behind "updated by" ids (users, grants, applications). `known` names need no
 * request; the admin and "system" are named by `whoChanged`; an id that fails stays an id.
 */
export async function loadNames(
  ids: string[],
  known: Record<string, string>,
  myId: string | null,
  signal: AbortSignal,
): Promise<Record<string, string>> {
  const names = { ...known }
  const unknown = [...new Set(ids)].filter((id) => id !== SYSTEM && id !== myId && !(id in names))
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

/** How a page names who changed something: "the system", "you", their name or their id. */
export function whoChanged(id: string, myId: string | null, names: Record<string, string>): string {
  if (id === SYSTEM) return t('user.by.system')
  if (id === myId) return t('user.by.you')
  return names[id] ?? id
}
