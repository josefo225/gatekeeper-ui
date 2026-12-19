import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { isWaitingCount, jsonResponse, mockApiRequests, pageOf, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import type { Application, Client } from './types.ts'

const webClient: Client = {
  clientId: 'mybudget-web',
  name: 'My Budget (web)',
  redirectUris: ['https://budget.example.com/callback', 'http://localhost:5173/callback'],
  postLogoutRedirectUris: [],
  scopes: ['email', 'openid'],
  application: { code: 'mybudget', name: 'My Budget' },
  createdAt: '2026-12-18T10:00:00Z',
}

const myBudget: Application = {
  code: 'mybudget',
  name: 'My Budget',
  active: true,
  version: 0,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
  updatedBy: 'system',
}

const problem = (status: number, body: object) => jsonResponse(status, { requestId: 'req-1', ...body })

/**
 * Opens the register page of `application` (My Budget by default); the POST is answered by
 * `create`, the new client's page by `webClient`.
 */
async function renderNewClientPage(create: (request: ApiRequest) => unknown, application = myBudget) {
  await logInAs()
  const requests = mockApiRequests((request) => {
    if (request.method === 'POST') return create(request)
    if (isWaitingCount(request.url)) return pageOf(0)
    if (request.url.pathname.endsWith('/applications/mybudget')) return application
    if (request.url.pathname.endsWith('/clients/mybudget-web')) return webClient
    return problem(404, { code: 'client.notFound', args: { id: 'x' } })
  })
  const router = createMemoryRouter(routes, { initialEntries: ['/applications/mybudget/clients/new'] })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1, name: 'Register a client for My Budget' })
  return { requests, router }
}

async function fillIn(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Client id'), 'mybudget-web')
  await user.type(screen.getByLabelText('Name'), 'My Budget (web)')
  await user.type(
    screen.getByLabelText(/^Redirect URIs/),
    'https://budget.example.com/callback{Enter}{Enter}  http://localhost:5173/callback ',
  )
  await user.click(screen.getByRole('checkbox', { name: 'profile' }))
  await user.click(screen.getByRole('button', { name: 'Register client' }))
}

const posts = (requests: ApiRequest[]) =>
  requests.filter((request) => request.method === 'POST').map((request) => request.body)

describe('NewClientPage', () => {
  it('names the application, starts with every scope (openid fixed) and links back to it', async () => {
    await renderNewClientPage(() => jsonResponse(201, webClient))

    expect(screen.getByRole('checkbox', { name: 'openid' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'openid' })).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: 'profile' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'email' })).toBeChecked()
    expect(screen.getByRole('link', { name: 'Back to My Budget' })).toHaveAttribute(
      'href',
      '/applications/mybudget',
    )
    await vi.waitFor(() =>
      expect(document.title).toBe('Register a client · My Budget · Applications · gatekeeper admin'),
    )
  })

  it('registers the client with one URI per line and opens its page', async () => {
    const { requests, router } = await renderNewClientPage(() => jsonResponse(201, webClient))
    const user = userEvent.setup()

    await fillIn(user)

    expect(await screen.findByRole('heading', { level: 1, name: 'My Budget (web)' })).toBeInTheDocument()
    expect(screen.getByText('The client mybudget-web is registered.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/applications/mybudget/clients/mybudget-web')
    expect(posts(requests)).toEqual([
      {
        clientId: 'mybudget-web',
        name: 'My Budget (web)',
        redirectUris: ['https://budget.example.com/callback', 'http://localhost:5173/callback'],
        postLogoutRedirectUris: [],
        scopes: ['openid', 'email'],
      },
    ])
  })

  it('shows client.invalidRedirectUri with the URI, keeping what was typed', async () => {
    await renderNewClientPage(() =>
      problem(422, { code: 'client.invalidRedirectUri', args: { uri: 'http://budget.example.com/cb' } }),
    )
    const user = userEvent.setup()

    await fillIn(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('http://budget.example.com/cb')
    expect(screen.getByLabelText('Client id')).toHaveValue('mybudget-web')
  })

  it('shows client.clientIdTaken', async () => {
    await renderNewClientPage(() =>
      problem(422, { code: 'client.clientIdTaken', args: { clientId: 'mybudget-web' } }),
    )
    const user = userEvent.setup()

    await fillIn(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A client with the id "mybudget-web" already exists.',
    )
  })

  it('shows application.inactive when the application was closed meanwhile', async () => {
    await renderNewClientPage(() =>
      problem(422, { code: 'application.inactive', args: { applicationCode: 'mybudget' } }),
    )
    const user = userEvent.setup()

    await fillIn(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('The application "mybudget" is closed')
  })

  it('shows an API error on one URI next to the redirect URIs', async () => {
    await renderNewClientPage(() =>
      problem(400, {
        code: 'request.validation',
        errors: { 'redirectUris[1]': { code: 'Size', args: { min: 0, max: 190 } } },
      }),
    )
    const user = userEvent.setup()

    await fillIn(user)

    expect(await screen.findByText('Must be between 0 and 190 long.')).toBeInTheDocument()
    expect(screen.getByLabelText(/^Redirect URIs/)).toHaveAttribute('aria-invalid', 'true')
  })
})

describe('NewClientPage application', () => {
  it('says when the application is closed', async () => {
    await renderNewClientPage(() => jsonResponse(201, webClient), { ...myBudget, active: false })

    expect(screen.getByText(/Closed applications cannot get new clients/)).toBeInTheDocument()
  })

  it('shows "application not found" on the error page for an unknown application', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await logInAs()
    mockApiRequests((request) =>
      isWaitingCount(request.url)
        ? pageOf(0)
        : problem(404, { code: 'application.notFound', args: { id: 'nope' } }),
    )

    render(
      <RouterProvider
        router={createMemoryRouter(routes, { initialEntries: ['/applications/nope/clients/new'] })}
      />,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('The application "nope" does not exist.')
  })
})
