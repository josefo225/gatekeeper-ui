import { redirect, type ActionFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import type { User } from './types.ts'

/** Creates a user, then opens their page (to grant them access); errors go back to the form. */
export async function newUserAction({ request }: ActionFunctionArgs) {
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')
  const result = await runAction(() =>
    api.post<User>('/users', {
      email: text('email'),
      name: text('name'),
      temporaryPassword: text('temporaryPassword'),
    }),
  )
  // `?created`: the user's page says they were created (and how to go on).
  return result.status === 'saved' ? redirect(`/users/${encodeURIComponent(result.data.id)}?created`) : result
}
