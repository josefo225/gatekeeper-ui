import { redirect, type ActionFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import type { Application } from './types.ts'

/** Creates an application, then opens its page; errors go back to the form. */
export async function newApplicationAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const result = await runAction(() =>
    api.post<Application>('/applications', {
      code: String(form.get('code') ?? ''),
      name: String(form.get('name') ?? ''),
    }),
  )
  // `?created`: the application's page says it was created.
  return result.status === 'saved'
    ? redirect(`/applications/${encodeURIComponent(result.data.code)}?created`)
    : result
}
