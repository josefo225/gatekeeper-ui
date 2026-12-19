import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { jsonResponse, mockWaitingCount, pageOf } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'

async function renderLoggedInAt(path: string) {
  await logInAs()
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

const navigation = () => within(screen.getByRole('navigation', { name: 'Main' }))

describe('AppLayout', () => {
  it('lands on the users waiting for access', async () => {
    mockWaitingCount(0)

    const router = await renderLoggedInAt('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'Waiting for access' })).toBeInTheDocument()
    expect(router.state.location.pathname + router.state.location.search).toBe('/users?hasAccess=false')
  })

  it('navigates between Users and Applications, marking the current section', async () => {
    mockWaitingCount(0)
    await renderLoggedInAt('/users')
    await screen.findByRole('heading', { level: 1, name: 'Users' })
    expect(navigation().getByRole('link', { name: 'Users' })).toHaveAttribute('aria-current', 'page')

    await userEvent.setup().click(navigation().getByRole('link', { name: 'Applications' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Applications' })).toBeInTheDocument()
    expect(navigation().getByRole('link', { name: 'Applications' })).toHaveAttribute('aria-current', 'page')
    expect(navigation().getByRole('link', { name: 'Users' })).not.toHaveAttribute('aria-current')
  })

  it('shows how many users wait for access, with a link to them', async () => {
    const fetchMock = mockWaitingCount(3)

    await renderLoggedInAt('/no-such-page')
    await screen.findByRole('heading', { level: 1, name: 'Page not found' })

    const waiting = navigation().getByRole('link', { name: 'Waiting for access (3)' })
    expect(waiting).toHaveAttribute('href', '/users?hasAccess=false')
    const [url] = fetchMock.mock.calls[0]
    expect(String(url)).toBe('http://gatekeeper.test/api/v1/users?hasAccess=false&active=true&size=1')
  })

  it('shows "loading" while the next page loads, keeping the current one', async () => {
    // The first request (the count) is answered at once; the next ones wait until released.
    const pending: (() => void)[] = []
    let calls = 0
    vi.spyOn(globalThis, 'fetch').mockImplementation(() => {
      calls += 1
      const response = jsonResponse(200, pageOf(calls === 1 ? 3 : 2))
      return calls === 1
        ? Promise.resolve(response)
        : new Promise((resolve) => pending.push(() => resolve(response)))
    })
    // The not-found page loads nothing: only the count is requested at first.
    await renderLoggedInAt('/no-such-page')
    await screen.findByRole('heading', { level: 1, name: 'Page not found' })
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('')

    await userEvent.setup().click(navigation().getByRole('link', { name: 'Waiting for access (3)' }))

    expect(status).toHaveTextContent('Loading…')
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    await vi.waitFor(() => expect(pending.length).toBeGreaterThan(0))
    pending.forEach((release) => release())
    expect(await screen.findByRole('heading', { level: 1, name: 'Waiting for access' })).toBeInTheDocument()
    expect(status).toHaveTextContent('')
    expect(navigation().getByRole('link', { name: 'Waiting for access (2)' })).toBeInTheDocument()
  })

  it('shows "page not found" inside the layout for an unknown address', async () => {
    mockWaitingCount(0)

    await renderLoggedInAt('/no-such-page')

    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/')
  })

  it('shows the error page with its error id when the count cannot be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      jsonResponse(500, { code: 'server.error', requestId: 'req-500' }),
    )

    await renderLoggedInAt('/users')

    expect(await screen.findByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Error id: req-500')
  })

  it('has a skip link to the page content', async () => {
    mockWaitingCount(0)

    await renderLoggedInAt('/users')

    expect(await screen.findByRole('link', { name: 'Skip to content' })).toHaveAttribute('href', '#main')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
  })
})
