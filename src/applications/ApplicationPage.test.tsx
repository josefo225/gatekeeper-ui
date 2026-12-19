import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { isWaitingCount, jsonResponse, mockApiRequests, pageOf, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import type { Application, Client } from './types.ts'

function anApp(changes: Partial<Application> = {}): Application {
  return {
    code: 'mybudget',
    name: 'My Budget',
    active: true,
    version: 2,
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-10T10:00:00Z',
    updatedBy: 'u-boss',
    ...changes,
  }
}

const problem = (status: number, body: object) => jsonResponse(status, { requestId: 'req-1', ...body })

/**
 * The API as the page sees it: GETs answer `state.application`, its `state.clients` (none by
 * default) and the boss's name; writes are answered by `write`, which may change the state (the
 * router reloads after each action).
 */
async function renderApplicationPage(
  state: { application: Application; clients?: Client[] },
  write: (request: ApiRequest) => unknown = () => problem(500, { code: 'server.error' }),
) {
  await logInAs()
  const requests = mockApiRequests((request) => {
    const path = request.url.pathname.replace('/api/v1', '')
    if (request.method !== 'GET') return write(request)
    if (isWaitingCount(request.url)) return pageOf(0)
    if (path === `/applications/${state.application.code}`) return state.application
    if (path === `/applications/${state.application.code}/clients`) return state.clients ?? []
    if (path === '/users/u-boss') return { id: 'u-boss', name: 'Boss' }
    return problem(404, { code: 'application.notFound', args: { id: path.split('/').pop() } })
  })
  const router = createMemoryRouter(routes, { initialEntries: [`/applications/${state.application.code}`] })
  render(<RouterProvider router={router} />)
  const { name, active } = state.application
  await screen.findByRole('heading', { level: 1, name: active ? name : `${name} (closed)` })
  return requests
}

const writes = (requests: ApiRequest[]) =>
  requests
    .filter((request) => request.method !== 'GET')
    .map((request) => ({ method: request.method, path: request.url.pathname, body: request.body }))

describe('ApplicationPage', () => {
  it('shows the details, who changed it last, and a link back to the list', async () => {
    await renderApplicationPage({ application: anApp() })

    expect(screen.getByText('mybudget')).toBeInTheDocument()
    expect(screen.getByText(/by Boss/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to applications' })).toHaveAttribute(
      'href',
      '/applications',
    )
    await vi.waitFor(() => expect(document.title).toBe('My Budget · Applications · gatekeeper admin'))
  })

  it('says a closed application is closed in the heading', async () => {
    await renderApplicationPage({ application: anApp({ active: false }) })

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('My Budget (closed)')
  })

  it('renames it with its version, enabling Save only after a change', async () => {
    const state = { application: anApp() }
    const requests = await renderApplicationPage(state, () => {
      state.application = anApp({ name: 'Budget', version: 3 })
      return state.application
    })
    const user = userEvent.setup()
    const save = screen.getByRole('button', { name: 'Save' })
    expect(save).toBeDisabled()

    await user.clear(screen.getByLabelText('Name'))
    await user.type(screen.getByLabelText('Name'), 'Budget')
    await user.click(save)

    expect(await screen.findByText('The name is saved.')).toBeInTheDocument()
    expect(writes(requests)).toEqual([
      { method: 'PUT', path: '/api/v1/applications/mybudget', body: { name: 'Budget', version: 2 } },
    ])
    expect(await screen.findByRole('heading', { level: 1, name: 'Budget' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('on a 409 says it changed elsewhere and shows the name as it is now', async () => {
    const state = { application: anApp() }
    await renderApplicationPage(state, () => {
      state.application = anApp({ name: 'Their Budget', version: 3 })
      return problem(409, { code: 'conflict.version' })
    })
    const user = userEvent.setup()

    await user.type(screen.getByLabelText('Name'), '!')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Someone else changed this.')
    expect(await screen.findByRole('heading', { level: 1, name: 'Their Budget' })).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('Their Budget')
  })

  it('closes after a warning, sending the version it loaded', async () => {
    const state = { application: anApp() }
    const requests = await renderApplicationPage(state, () => {
      state.application = anApp({ active: false, version: 3 })
      return state.application
    })
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Close' }))
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText(/Every client of My Budget stops working/)).toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Close' }))

    expect(await screen.findByText('The application is closed.')).toBeInTheDocument()
    expect(writes(requests)).toEqual([
      { method: 'PATCH', path: '/api/v1/applications/mybudget/active', body: { active: false, version: 2 } },
    ])
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('My Budget (closed)')
  })

  it('reopens without asking', async () => {
    const state = { application: anApp({ active: false }) }
    const requests = await renderApplicationPage(state, () => {
      state.application = anApp({ version: 3 })
      return state.application
    })

    await userEvent.setup().click(screen.getByRole('button', { name: 'Reopen' }))

    expect(await screen.findByText('The application is open again.')).toBeInTheDocument()
    expect(writes(requests)).toEqual([
      { method: 'PATCH', path: '/api/v1/applications/mybudget/active', body: { active: true, version: 2 } },
    ])
  })

  it("doesn't let the admin close gatekeeper", async () => {
    await renderApplicationPage({ application: anApp({ code: 'gatekeeper', name: 'gatekeeper' }) })

    expect(screen.getByRole('button', { name: 'Close' })).toBeDisabled()
    expect(screen.getByText(/cannot be closed: this admin UI uses it/)).toBeInTheDocument()
  })

  it('shows "application not found" on the error page for an unknown code', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await logInAs()
    mockApiRequests((request) =>
      isWaitingCount(request.url)
        ? pageOf(0)
        : problem(404, { code: 'application.notFound', args: { id: 'nope' } }),
    )

    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/applications/nope'] })} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('The application "nope" does not exist.')
  })
})

const webClient: Client = {
  clientId: 'mybudget-web',
  name: 'My Budget (web)',
  redirectUris: ['https://budget.example.com/callback'],
  postLogoutRedirectUris: ['https://budget.example.com/'],
  scopes: ['email', 'openid', 'profile'],
  application: { code: 'mybudget', name: 'My Budget' },
  createdAt: '2026-12-02T10:00:00Z',
}

describe('ApplicationPage clients', () => {
  it('lists the clients, each linking to its page, with a link to register one', async () => {
    await renderApplicationPage({ application: anApp(), clients: [webClient] })

    const table = within(screen.getByRole('table', { name: 'Clients' }))
    expect(table.getByRole('link', { name: 'mybudget-web' })).toHaveAttribute(
      'href',
      '/applications/mybudget/clients/mybudget-web',
    )
    expect(table.getByText('https://budget.example.com/callback')).toBeInTheDocument()
    expect(table.getByText('email, openid, profile')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Register a client' })).toHaveAttribute(
      'href',
      '/applications/mybudget/clients/new',
    )
  })

  it('says when there are no clients, and offers no registration while closed', async () => {
    await renderApplicationPage({ application: anApp({ active: false }) })

    expect(screen.getByText('This application has no clients yet.')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Register a client' })).not.toBeInTheDocument()
    expect(screen.getByText(/Closed applications cannot get new clients/)).toBeInTheDocument()
  })
})
