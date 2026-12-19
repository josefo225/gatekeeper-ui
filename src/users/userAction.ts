import type { ActionFunctionArgs } from 'react-router'
import { api } from '../api/api.ts'
import { runAction } from '../api/runAction.ts'
import { parseRoles } from './roles.ts'
import type { Grant, User } from './types.ts'

/**
 * The user detail page's changes, picked by the form's `intent`: edit the email and name, deactivate / reactivate, grant
 * access, change roles, revoke and reset the password. Updates send back the version the page loaded.
 */
export async function userAction({ params, request }: ActionFunctionArgs) {
  const userPath = `/users/${encodeURIComponent(params.id ?? '')}`
  const form = await request.formData()
  const text = (name: string) => String(form.get(name) ?? '')
  const accessPath = `${userPath}/access/${encodeURIComponent(text('applicationCode'))}`

  switch (text('intent')) {
    case 'edit':
      return runAction(() =>
        api.put<User>(userPath, {
          email: text('email'),
          name: text('name'),
          version: Number(text('version')),
        }),
      )
    case 'setActive':
      return runAction(() =>
        api.patch<User>(`${userPath}/active`, {
          active: text('active') === 'true',
          version: Number(text('version')),
        }),
      )
    case 'grant':
      return runAction(() =>
        api.post<Grant>(`${userPath}/access`, {
          applicationCode: text('applicationCode'),
          roles: parseRoles(text('roles')),
        }),
      )
    case 'changeRoles':
      return runAction(() =>
        api.put<Grant>(accessPath, { roles: parseRoles(text('roles')), version: Number(text('version')) }),
      )
    case 'resetPassword':
      return runAction(() =>
        api.put<User>(`${userPath}/password`, {
          temporaryPassword: text('temporaryPassword'),
          version: Number(text('version')),
        }),
      )
    case 'revoke':
      return runAction(async () => {
        await api.delete(accessPath)
        return text('applicationCode')
      })
    default:
      throw new Error(`Unknown intent ${text('intent')}`)
  }
}
