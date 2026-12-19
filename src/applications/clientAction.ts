import { redirect, type ActionFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { clientBody } from './clientForm.ts'
import type { Client } from './types.ts'

/**
 * The client page's changes, picked by the form's `intent`: save (replaces name, URIs and
 * scopes; no version, the last change wins) and delete (final), which goes back to the application.
 */
export async function clientAction({ params, request }: ActionFunctionArgs) {
  const applicationPath = `/applications/${encodeURIComponent(params.code ?? '')}`
  const clientId = params.clientId ?? ''
  const path = `${applicationPath}/clients/${encodeURIComponent(clientId)}`
  const form = await request.formData()

  switch (form.get('intent')) {
    case 'save':
      return runAction(() => api.put<Client>(path, clientBody(form)))
    case 'delete': {
      const result = await runAction(() => api.delete(path))
      // `?clientDeleted`: the application's page says which client was deleted.
      return result.status === 'saved'
        ? redirect(`${applicationPath}?clientDeleted=${encodeURIComponent(clientId)}`)
        : result
    }
    default:
      throw new Error(`Unknown intent ${String(form.get('intent'))}`)
  }
}
