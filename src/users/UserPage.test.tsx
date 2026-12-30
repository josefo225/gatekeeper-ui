import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import type { Application } from '../applications/types.ts'
import { routes } from '../routes.tsx'
import { isWaitingCount, jsonResponse, mockApiRequests, pageOf, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import type { Grant, User } from './types.ts'

// The logged-in admin (fakeUser) has the id "user-1".
const ME = 'user-1'

const application = (code: string, name: string): Application => ({
  code,
  name,
  active: true,
  version: 0,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
  updatedBy: 'system',
})
const openApplications = [
  application('gatekeeper', 'gatekeeper'),
  application('mybudget', 'My Budget'),
  application('notes', 'Notes'),
]

const myBudgetGrant: Grant = {
  application: { code: 'mybudget', name: 'My Budget' },
  roles: ['USER', 'OWNER'],
  version: 0,
  createdAt: '2026-12-15T10:00:00Z',
  updatedAt: '2026-12-16T10:00:00Z',
  updatedBy: 'u-boss',
}

function anAna(changes: Partial<User> = {}): User {
  return {
    id: 'u-ana',
    email: 'ana@example.com',
    name: 'Ana',
    active: true,
    passwordChangeRequired: false,
    version: 3,
    createdAt: '2026-12-15T10:00:00Z',
    updatedAt: '2026-12-16T10:00:00Z',
    updatedBy: 'system',
    access: [myBudgetGrant],
    ...changes,
  }
}

const problem = (status: number, body: object) => jsonResponse(status, { requestId: 'req-1', ...body })

/**
 * The API as the page sees it: GETs answer `state.user` (and the boss's name); writes are
 * answered by `write`, which may change `state.user` (the router reloads after each action).
 */
async function renderUserPage(
  state: { user: User },
  write: (request: ApiRequest) => unknown = () => problem(500, { code: 'server.error' }),
) {
  await logInAs()
  const requests = mockApiRequests((request) => {
    const path = request.url.pathname.replace('/api/v1', '')
    if (request.method !== 'GET') return write(request)
    if (isWaitingCount(request.url)) return pageOf(0)
    if (path === '/applications') return { ...pageOf(3), content: openApplications }
    if (path === `/users/${state.user.id}`) return state.user
    if (path === '/users/u-boss') return { ...anAna(), id: 'u-boss', name: 'Boss' }
    return problem(404, { code: 'user.notFound', args: { id: path.split('/').pop() } })
  })
  const router = createMemoryRouter(routes, { initialEntries: [`/users/${state.user.id}`] })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', {
    level: 1,
    name: state.user.active ? state.user.name : `${state.user.name} (inactive)`,
  })
  return requests
}

const writes = (requests: ApiRequest[]) =>
  requests
    .filter((request) => request.method !== 'GET')
    .map((request) => ({ method: request.method, path: request.url.pathname, body: request.body }))

/** Edits roles through their dialog: removes, then adds, then saves (fills the read-only field). */
async function editRoles(
  user: ReturnType<typeof userEvent.setup>,
  editButton: string,
  changes: { remove?: string[]; add?: string[] },
) {
  await user.click(screen.getByRole('button', { name: editButton }))
  const dialog = within(screen.getByRole('dialog'))
  for (const role of changes.remove ?? []) {
    await user.click(dialog.getByRole('button', { name: `Remove ${role}` }))
  }
  for (const role of changes.add ?? []) {
    await user.type(dialog.getByRole('textbox', { name: 'New role' }), `${role}{Enter}`)
  }
  await user.click(dialog.getByRole('button', { name: 'Save' }))
}

const accessRow = (applicationName: string) =>
  screen.getByRole('rowheader', { name: new RegExp(applicationName) }).closest('tr') ?? document.body

describe('UserPage', () => {
  it('shows the details, the grants and who changed them', async () => {
    const requests = await renderUserPage({ user: anAna() })

    expect(screen.getByText('ana@example.com')).toBeInTheDocument()
    expect(screen.getByText(/by the system/)).toBeInTheDocument()
    const row = within(accessRow('My Budget'))
    expect(row.getByRole('textbox', { name: 'Roles in My Budget' })).toHaveValue('USER, OWNER')
    expect(row.getByText(/by Boss/)).toBeInTheDocument()
    expect(requests.map((request) => request.url.pathname + request.url.search)).toEqual(
      expect.arrayContaining([
        '/api/v1/users/u-ana',
        '/api/v1/applications?active=true&size=100&sort=name',
        '/api/v1/users/u-boss',
      ]),
    )
  })

  it('shows the id when the name of who changed it cannot be loaded, and "you" for the admin', async () => {
    await renderUserPage({
      user: anAna({ updatedBy: ME, access: [{ ...myBudgetGrant, updatedBy: 'u-gone' }] }),
    })

    expect(screen.getByText(/by you/)).toBeInTheDocument()
    expect(within(accessRow('My Budget')).getByText(/by u-gone/)).toBeInTheDocument()
  })

  it('is opened from the users list', async () => {
    await logInAs()
    mockApiRequests((request) => {
      if (isWaitingCount(request.url)) return pageOf(0)
      if (request.url.pathname === '/api/v1/users') return { ...pageOf(1), content: [anAna()] }
      if (request.url.pathname === '/api/v1/applications') return { ...pageOf(3), content: openApplications }
      return anAna()
    })
    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/users'] })} />)

    await userEvent.setup().click(await screen.findByRole('link', { name: 'Ana' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Ana' })).toBeInTheDocument()
  })

  it('deactivates after asking, sending the version it loaded', async () => {
    const state = { user: anAna() }
    const requests = await renderUserPage(state, (request) => {
      state.user = anAna({ active: false, version: 4 })
      return request.method === 'PATCH' ? state.user : undefined
    })
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Deactivate' }))
    const dialog = screen.getByRole('dialog', { name: 'Deactivate Ana?' })
    expect(writes(requests)).toEqual([])
    await user.click(within(dialog).getByRole('button', { name: 'Deactivate' }))

    expect(await screen.findByText('The account is deactivated.')).toBeInTheDocument()
    expect(writes(requests)).toEqual([
      { method: 'PATCH', path: '/api/v1/users/u-ana/active', body: { active: false, version: 3 } },
    ])
    expect(screen.getByText('Inactive')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reactivate' })).toBeInTheDocument()
  })

  it("doesn't let the admin deactivate their own account", async () => {
    await renderUserPage({ user: anAna({ id: ME, name: 'Ada Admin' }) })

    expect(screen.getByRole('button', { name: 'Deactivate' })).toBeDisabled()
    expect(screen.getByText('You cannot deactivate your own account.')).toBeInTheDocument()
  })

  it("shows the API's refusal to deactivate", async () => {
    await renderUserPage({ user: anAna() }, () => problem(422, { code: 'user.selfDeactivation' }))
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Deactivate' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Deactivate' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('You cannot deactivate your own account.')
    expect(screen.getByRole('alert')).toHaveTextContent('Error id: req-1')
  })

  it('reactivates without asking', async () => {
    const state = { user: anAna({ active: false, version: 4 }) }
    const requests = await renderUserPage(state, () => {
      state.user = anAna({ version: 5 })
      return state.user
    })

    await userEvent.setup().click(screen.getByRole('button', { name: 'Reactivate' }))

    expect(await screen.findByText('The account is active again.')).toBeInTheDocument()
    expect(writes(requests)).toEqual([
      { method: 'PATCH', path: '/api/v1/users/u-ana/active', body: { active: true, version: 4 } },
    ])
  })

  it('grants access to an open application the user does not have yet', async () => {
    const state = { user: anAna() }
    const notesGrant: Grant = {
      ...myBudgetGrant,
      application: { code: 'notes', name: 'Notes' },
      roles: ['USER'],
    }
    const requests = await renderUserPage(state, () => {
      state.user = anAna({ access: [myBudgetGrant, notesGrant] })
      return notesGrant
    })
    const user = userEvent.setup()
    const picker = screen.getByRole('combobox', { name: 'Application' })
    expect(
      within(picker)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual(['Choose an application', 'gatekeeper (gatekeeper)', 'Notes (notes)'])

    await user.selectOptions(picker, 'notes')
    await editRoles(user, 'Edit roles', { add: ['USER', 'EDITOR'] })
    expect(screen.getByRole('textbox', { name: 'Roles' })).toHaveValue('USER, EDITOR')
    await user.click(screen.getByRole('button', { name: 'Grant access' }))

    expect(await screen.findByText('Access to Notes granted.')).toBeInTheDocument()
    expect(writes(requests)).toEqual([
      {
        method: 'POST',
        path: '/api/v1/users/u-ana/access',
        body: { applicationCode: 'notes', roles: ['USER', 'EDITOR'] },
      },
    ])
    expect(within(accessRow('Notes')).getByRole('textbox')).toHaveValue('USER')
  })

  it('shows access.exists when the user got that access meanwhile', async () => {
    await renderUserPage({ user: anAna() }, () =>
      problem(422, { code: 'access.exists', args: { applicationCode: 'notes' } }),
    )
    const user = userEvent.setup()

    await user.selectOptions(screen.getByRole('combobox', { name: 'Application' }), 'notes')
    await editRoles(user, 'Edit roles', { add: ['USER'] })
    await user.click(screen.getByRole('button', { name: 'Grant access' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('The user already has access to "notes"')
  })

  it("changes the roles when the dialog is saved, sending the grant's version", async () => {
    const state = { user: anAna() }
    const requests = await renderUserPage(state, () => {
      const saved = { ...myBudgetGrant, roles: ['USER', 'EDITOR'], version: 1 }
      state.user = anAna({ access: [saved] })
      return saved
    })
    const user = userEvent.setup()
    expect(within(accessRow('My Budget')).queryByRole('button', { name: /save/i })).not.toBeInTheDocument()

    await editRoles(user, 'Edit roles in My Budget', { remove: ['OWNER'], add: ['EDITOR'] })

    expect(await screen.findByText('Roles saved.')).toBeInTheDocument()
    expect(within(accessRow('My Budget')).getByRole('textbox', { name: 'Roles in My Budget' })).toHaveValue(
      'USER, EDITOR',
    )
    expect(writes(requests)).toEqual([
      {
        method: 'PUT',
        path: '/api/v1/users/u-ana/access/mybudget',
        body: { roles: ['USER', 'EDITOR'], version: 0 },
      },
    ])
  })

  it("shows the API's error for one role next to the roles", async () => {
    await renderUserPage({ user: anAna() }, () =>
      problem(400, {
        code: 'request.validation',
        errors: {
          'roles[1]': { code: 'Size', message: 'size must be between 1 and 50', args: { min: 1, max: 50 } },
        },
      }),
    )

    await editRoles(userEvent.setup(), 'Edit roles in My Budget', { add: ['A_VERY_LONG_ROLE'] })

    const roles = within(accessRow('My Budget')).getByRole('textbox', { name: 'Roles in My Budget' })
    expect(await screen.findByText('Must be between 1 and 50 long.')).toBeInTheDocument()
    // The field keeps what was sent, to fix it from there.
    expect(roles).toHaveValue('USER, OWNER, A_VERY_LONG_ROLE')
    expect(roles).toHaveAttribute('aria-invalid', 'true')
    expect(roles).toHaveAccessibleDescription(/Must be between 1 and 50 long\./)
  })

  it('on a 409 says the roles changed elsewhere and shows them as they are now', async () => {
    const state = { user: anAna() }
    await renderUserPage(state, () => {
      // Someone else saved first: the reload brings their roles.
      state.user = anAna({ access: [{ ...myBudgetGrant, roles: ['VIEWER'], version: 1 }] })
      return problem(409, { code: 'conflict.version' })
    })

    await editRoles(userEvent.setup(), 'Edit roles in My Budget', { remove: ['OWNER'] })

    expect(await screen.findByRole('alert')).toHaveTextContent('Someone else changed this')
    await vi.waitFor(() =>
      expect(within(accessRow('My Budget')).getByRole('textbox', { name: 'Roles in My Budget' })).toHaveValue(
        'VIEWER',
      ),
    )
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })

  it('revokes after asking, then moves the focus to the access section', async () => {
    const state = { user: anAna() }
    const requests = await renderUserPage(state, () => {
      state.user = anAna({ access: [] })
      return new Response(null, { status: 204 })
    })
    const user = userEvent.setup()

    await user.click(within(accessRow('My Budget')).getByRole('button', { name: 'Revoke' }))
    const dialog = screen.getByRole('dialog', { name: 'Revoke access to My Budget?' })
    expect(dialog).toHaveTextContent('Ana loses access to My Budget')
    await user.click(within(dialog).getByRole('button', { name: 'Revoke' }))

    expect(await screen.findByText('Access to mybudget revoked.')).toBeInTheDocument()
    expect(writes(requests)).toEqual([
      { method: 'DELETE', path: '/api/v1/users/u-ana/access/mybudget', body: undefined },
    ])
    expect(screen.getByText('This user has no access to any application yet.')).toBeInTheDocument()
    await vi.waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Access' })).toHaveFocus())
  })

  it('shows access.lastAdmin when revoking the last admin', async () => {
    await renderUserPage({ user: anAna() }, () => problem(422, { code: 'access.lastAdmin' }))
    const user = userEvent.setup()

    await user.click(within(accessRow('My Budget')).getByRole('button', { name: 'Revoke' }))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Revoke' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This is the last active admin')
  })

  it('shows "user not found" on the error page for an unknown user', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await logInAs()
    mockApiRequests((request) =>
      isWaitingCount(request.url)
        ? pageOf(0)
        : request.url.pathname === '/api/v1/applications'
          ? pageOf(0)
          : problem(404, { code: 'user.notFound', args: { id: 'u-x' } }),
    )

    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/users/u-x'] })} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('This user does not exist (id u-x).')
  })
})

const PASSWORD = 'temporary-pass-1'
const passwordField = () => screen.getByLabelText('Temporary password')
const confirmField = () => screen.getByLabelText('Repeat the temporary password')

async function typePasswords(user: ReturnType<typeof userEvent.setup>, password: string, confirm: string) {
  await user.type(passwordField(), password)
  await user.type(confirmField(), confirm)
  await user.click(screen.getByRole('button', { name: 'Reset password' }))
}

describe('UserPage password reset', () => {
  it("sends the temporary password with the user's version, clears the fields and confirms", async () => {
    const state = { user: anAna() }
    const requests = await renderUserPage(state, () => {
      state.user = anAna({ passwordChangeRequired: true, version: 4 })
      return state.user
    })
    const user = userEvent.setup()

    expect(passwordField()).toHaveAttribute('autocomplete', 'new-password')
    expect(passwordField()).toHaveValue('')
    await typePasswords(user, PASSWORD, PASSWORD)

    expect(
      await screen.findByText('The password is reset. Ana must choose a new one at the next login.'),
    ).toBeInTheDocument()
    expect(writes(requests)).toEqual([
      {
        method: 'PUT',
        path: '/api/v1/users/u-ana/password',
        body: { temporaryPassword: PASSWORD, version: 3 },
      },
    ])
    expect(passwordField()).toHaveValue('')
    expect(confirmField()).toHaveValue('')
    expect(await screen.findByText('Yes, at the next login')).toBeInTheDocument()
  })

  it("doesn't send when the two passwords differ, and clears them", async () => {
    const requests = await renderUserPage({ user: anAna() })
    const user = userEvent.setup()

    await typePasswords(user, PASSWORD, `${PASSWORD}x`)

    expect(screen.getByText('The two passwords are not the same. Type them again.')).toBeInTheDocument()
    expect(confirmField()).toHaveAttribute('aria-invalid', 'true')
    expect(passwordField()).toHaveValue('')
    expect(confirmField()).toHaveValue('')
    expect(writes(requests)).toEqual([])
  })

  it("shows the API's error for the password next to it, and clears the fields", async () => {
    await renderUserPage({ user: anAna() }, () =>
      problem(400, {
        code: 'request.validation',
        errors: { temporaryPassword: { code: 'Size', args: { min: 12, max: 128 } } },
      }),
    )
    const user = userEvent.setup()

    await typePasswords(user, PASSWORD, PASSWORD)

    expect(await screen.findByText('Must be between 12 and 128 long.')).toBeInTheDocument()
    expect(passwordField()).toHaveAttribute('aria-invalid', 'true')
    expect(passwordField()).toHaveValue('')
    expect(confirmField()).toHaveValue('')
  })

  it('on a 409 says the user changed elsewhere', async () => {
    await renderUserPage({ user: anAna() }, () => problem(409, { code: 'conflict.version' }))
    const user = userEvent.setup()

    await typePasswords(user, PASSWORD, PASSWORD)

    expect(await screen.findByRole('alert')).toHaveTextContent('Someone else changed this.')
  })
})

describe('UserPage name and email', () => {
  it("saves the email and name with the user's version and shows the new values", async () => {
    const state = { user: anAna() }
    const requests = await renderUserPage(state, () => {
      state.user = anAna({ email: 'ana.b@example.com', name: 'Ana B', version: 4 })
      return state.user
    })
    const user = userEvent.setup()

    const email = screen.getByLabelText('Email')
    expect(email).toHaveValue('ana@example.com')
    await user.clear(email)
    await user.type(email, 'ana.b@example.com')
    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Ana B')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByText('The name and email are saved.')).toBeInTheDocument()
    expect(writes(requests)).toEqual([
      {
        method: 'PUT',
        path: '/api/v1/users/u-ana',
        body: { email: 'ana.b@example.com', name: 'Ana B', version: 3 },
      },
    ])
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana B' })).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Ana B')
  })

  it('shows user.emailTaken', async () => {
    await renderUserPage({ user: anAna() }, () =>
      problem(422, { code: 'user.emailTaken', args: { email: 'boss@example.com' } }),
    )
    const user = userEvent.setup()

    await user.clear(screen.getByLabelText('Email'))
    await user.type(screen.getByLabelText('Email'), 'boss@example.com')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Another user already has the email boss@example.com.',
    )
  })

  it('on a 409 says the user changed elsewhere and shows them as they are now', async () => {
    const state = { user: anAna() }
    await renderUserPage(state, () => {
      state.user = anAna({ name: 'Ana Changed', version: 4 })
      return problem(409, { code: 'conflict.version' })
    })
    const user = userEvent.setup()

    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Ana Mine')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Someone else changed this.')
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Changed' })).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Ana Changed')
  })
})

describe('UserPage navigation and layout', () => {
  it('names the browser tab after the user and, opened directly, goes back to the users list', async () => {
    await renderUserPage({ user: anAna() })

    await vi.waitFor(() => expect(document.title).toBe('Ana · Users · gatekeeper admin'))
    expect(screen.getByRole('link', { name: 'Back to users' })).toHaveAttribute('href', '/users')
  })

  it('says an inactive user is inactive in the heading', async () => {
    await renderUserPage({ user: anAna({ active: false }) })

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ana (inactive)')
  })

  it('shows the sections in order, with the account status last', async () => {
    await renderUserPage({ user: anAna() })

    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Name and email',
      'Access',
      'Grant access',
      'Password',
      'Account status',
    ])
  })

  it('enables Save only when the name or email differs from the saved one', async () => {
    await renderUserPage({ user: anAna() })
    const user = userEvent.setup()
    const save = screen.getByRole('button', { name: 'Save' })
    expect(save).toBeDisabled()

    await user.type(screen.getByLabelText('Name'), 'x')
    expect(save).toBeEnabled()

    await user.type(screen.getByLabelText('Name'), '{Backspace}')
    expect(save).toBeDisabled()
  })
})
