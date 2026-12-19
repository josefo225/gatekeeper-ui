import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { isWaitingCount, jsonResponse, mockApiRequests, pageOf, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import type { Application, Client } from './types.ts'

const myBudget: Application = {
  code: 'mybudget',
  name: 'My Budget',
  active: true,
  version: 0,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
  updatedBy: 'system',
}

function aClient(changes: Partial<Client> = {}): Client {
  return {
    clientId: 'mybudget-web',
    name: 'My Budget (web)',
    redirectUris: ['https://budget.example.com/callback'],
    postLogoutRedirectUris: ['https://budget.example.com/'],
    scopes: ['email', 'openid', 'profile'],
    application: { code: 'mybudget', name: 'My Budget' },
    createdAt: '2026-12-02T10:00:00Z',
    ...changes,
  }
}

const problem = (status: number, body: object) => jsonResponse(status, { requestId: 'req-1', ...body })

/**
 * The API as the page sees it: `state.client` (gone once deleted) and its application; writes are
 * answered by `write`, which may change the state (the router reloads after each action).
 */
async function renderClientPage(
  state: { client: Client | null },
  write: (request: ApiRequest) => unknown = () => problem(500, { code: 'server.error' }),
) {
  const clientId = state.client?.clientId ?? ''
  await logInAs()
  const requests = mockApiRequests((request) => {
    const path = request.url.pathname.replace('/api/v1', '')
    if (request.method !== 'GET') return write(request)
    if (isWaitingCount(request.url)) return pageOf(0)
    if (path === '/applications/mybudget') return myBudget
    if (path === '/applications/mybudget/clients') return state.client ? [state.client] : []
    if (path === `/applications/mybudget/clients/${clientId}` && state.client) return state.client
    return problem(404, { code: 'client.notFound', args: { id: path.split('/').pop() } })
  })
  const router = createMemoryRouter(routes, {
    initialEntries: [`/applications/mybudget/clients/${clientId}`],
  })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1, name: state.client?.name })
  return { requests, router }
}

const writes = (requests: ApiRequest[]) =>
  requests
    .filter((request) => request.method !== 'GET')
    .map((request) => ({ method: request.method, path: request.url.pathname, body: request.body }))

describe('ClientPage', () => {
  it('shows the details and the settings as they are', async () => {
    await renderClientPage({ client: aClient() })

    expect(screen.getByText('My Budget (mybudget)')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Redirect URIs/)).toHaveValue('https://budget.example.com/callback')
    expect(screen.getByRole('checkbox', { name: 'email' })).toBeChecked()
    expect(screen.getByRole('link', { name: 'Back to the application' })).toHaveAttribute(
      'href',
      '/applications/mybudget',
    )
    await vi.waitFor(() =>
      expect(document.title).toBe('My Budget (web) · My Budget · Applications · gatekeeper admin'),
    )
  })

  it('saves the settings, enabling Save only after a change', async () => {
    const state: { client: Client | null } = { client: aClient() }
    const { requests } = await renderClientPage(state, () => {
      state.client = aClient({ scopes: ['openid', 'profile'] })
      return state.client
    })
    const user = userEvent.setup()
    const save = screen.getByRole('button', { name: 'Save' })
    expect(save).toBeDisabled()

    await user.click(screen.getByRole('checkbox', { name: 'email' }))
    expect(save).toBeEnabled()
    await user.click(save)

    expect(await screen.findByText('The client is saved.')).toBeInTheDocument()
    expect(writes(requests)).toEqual([
      {
        method: 'PUT',
        path: '/api/v1/applications/mybudget/clients/mybudget-web',
        body: {
          name: 'My Budget (web)',
          redirectUris: ['https://budget.example.com/callback'],
          postLogoutRedirectUris: ['https://budget.example.com/'],
          scopes: ['openid', 'profile'],
        },
      },
    ])
    expect(screen.getByRole('checkbox', { name: 'email' })).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })

  it('keeps Save enabled after an error, to fix and send again', async () => {
    await renderClientPage({ client: aClient() }, () =>
      problem(422, { code: 'client.invalidRedirectUri', args: { uri: 'http://x.example/cb' } }),
    )
    const user = userEvent.setup()

    await user.type(screen.getByLabelText(/^Redirect URIs/), '{Enter}http://x.example/cb')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('http://x.example/cb')
    expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
  })

  it('deletes after asking, then shows the application without it', async () => {
    const state: { client: Client | null } = { client: aClient() }
    const { requests, router } = await renderClientPage(state, () => {
      state.client = null
      return new Response(null, { status: 204 })
    })
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Delete client' }))
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByText(/Deleting is final/)).toBeInTheDocument()
    expect(dialog.queryByText(/this admin UI uses/)).not.toBeInTheDocument()
    await user.click(dialog.getByRole('button', { name: 'Delete client' }))

    expect(await screen.findByText('The client mybudget-web is deleted.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/applications/mybudget')
    expect(screen.getByText('This application has no clients yet.')).toBeInTheDocument()
    expect(writes(requests)).toEqual([
      { method: 'DELETE', path: '/api/v1/applications/mybudget/clients/mybudget-web', body: undefined },
    ])
  })

  it("warns harder before deleting the admin UI's own client", async () => {
    // .env.test sets the admin UI's client id.
    await renderClientPage({
      client: aClient({ clientId: import.meta.env.VITE_CLIENT_ID, name: 'Admin UI' }),
    })
    const user = userEvent.setup()

    // On the page and, once opened, in the dialog.
    expect(screen.getAllByText(/This is the client this admin UI uses/).length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: 'Delete client' }))
    expect(within(screen.getByRole('dialog')).getByText(/this admin UI uses/)).toBeInTheDocument()
  })

  it('shows "client not found" on the error page for an unknown client', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await logInAs()
    mockApiRequests((request) =>
      isWaitingCount(request.url)
        ? pageOf(0)
        : problem(404, { code: 'client.notFound', args: { id: 'nope' } }),
    )

    render(
      <RouterProvider
        router={createMemoryRouter(routes, { initialEntries: ['/applications/mybudget/clients/nope'] })}
      />,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The client "nope" does not exist in this application.',
    )
  })
})
