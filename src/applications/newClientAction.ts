import { redirect, type ActionFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { clientBody } from './clientForm.ts'
import type { Client } from './types.ts'

/** Registers a client of the application, then opens its page; errors go back to the form. */
export async function newClientAction({ params, request }: ActionFunctionArgs) {
  const applicationPath = `/applications/${encodeURIComponent(params.code ?? '')}`
  const form = await request.formData()
  const result = await runAction(() =>
    api.post<Client>(`${applicationPath}/clients`, {
      clientId: String(form.get('clientId') ?? ''),
      ...clientBody(form),
    }),
  )
  // `?created`: the client's page says it was registered.
  return result.status === 'saved'
    ? redirect(`${applicationPath}/clients/${encodeURIComponent(result.data.clientId)}?created`)
    : result
}
