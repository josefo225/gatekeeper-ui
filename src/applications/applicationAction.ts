import type { ActionFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import type { Application } from './types.ts'

/**
 * The application page's changes, picked by the form's `intent`: rename, close / reopen.
 * Updates send back the version the page loaded.
 */
export async function applicationAction({ params, request }: ActionFunctionArgs) {
  const path = `/applications/${encodeURIComponent(params.code ?? '')}`
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')

  switch (text('intent')) {
    case 'rename':
      return runAction(() =>
        api.put<Application>(path, { name: text('name'), version: Number(text('version')) }),
      )
    case 'setActive':
      return runAction(() =>
        api.patch<Application>(`${path}/active`, {
          active: text('active') === 'true',
          version: Number(text('version')),
        }),
      )
    default:
      throw new Error(`Unknown intent ${text('intent')}`)
  }
}
