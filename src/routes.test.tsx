import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { userManager } from './auth/userManager.ts'
import { routes } from './routes.tsx'
import { fakeUser, logInAs } from './test/auth.ts'

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

describe('routes', () => {
  it('sends a visitor without a login to gatekeeper, coming back to the same page', async () => {
    const signinRedirect = vi.spyOn(userManager, 'signinRedirect').mockResolvedValue()

    renderAt('/?view=waiting')

    await waitFor(() => expect(signinRedirect).toHaveBeenCalledWith({ state: '/?view=waiting' }))
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it('shows the page with the admin name and a logout button to a logged-in admin', async () => {
    await logInAs(fakeUser({ name: 'Ada Admin' }))

    renderAt('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'gatekeeper admin' })).toBeInTheDocument()
    expect(screen.getByRole('banner')).toHaveTextContent('Ada Admin')
    expect(screen.getByRole('button', { name: 'Log out' })).toBeEnabled()
  })

  it('shows "not an admin" with a logout button to a user without the ADMIN role', async () => {
    await logInAs(fakeUser({ roles: ['USER'], email: 'bob@example.com' }))

    renderAt('/')

    expect(await screen.findByRole('heading', { level: 1, name: 'Not an admin' })).toBeInTheDocument()
    expect(screen.getByText(/bob@example\.com does not have the ADMIN role/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument()
    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
  })

  it('logs out through gatekeeper', async () => {
    const signoutRedirect = vi.spyOn(userManager, 'signoutRedirect').mockResolvedValue()
    await logInAs()
    renderAt('/')

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Log out' }))

    expect(signoutRedirect).toHaveBeenCalledOnce()
  })

  it('shows "logged out" when the token renewal fails, and logs in again from there', async () => {
    const signinRedirect = vi.spyOn(userManager, 'signinRedirect').mockResolvedValue()
    await logInAs()
    renderAt('/?view=waiting')
    await screen.findByRole('button', { name: 'Log out' })

    // The event oidc-client-ts raises when a renewal fails (faking a real one needs timers and the token endpoint).
    // oxlint-disable-next-line no-underscore-dangle
    await act(() => userManager.events._raiseSilentRenewError(new Error('invalid_grant')))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'You have been logged out' }),
    ).toBeInTheDocument()
    await userEvent.setup().click(screen.getByRole('button', { name: 'Log in' }))
    expect(signinRedirect).toHaveBeenCalledWith({ state: '/?view=waiting' })
  })

  it('completes the login on /callback and goes back to the page the admin was on', async () => {
    const user = fakeUser({ state: '/?view=waiting' })
    const callback = vi.spyOn(userManager, 'signinRedirectCallback').mockImplementation(async () => {
      await logInAs(user)
      return user
    })

    const router = renderAt('/callback?code=abc&state=xyz')

    expect(await screen.findByRole('heading', { level: 1, name: 'gatekeeper admin' })).toBeInTheDocument()
    expect(callback).toHaveBeenCalledWith(expect.stringContaining('/callback?code=abc&state=xyz'))
    expect(router.state.location.pathname + router.state.location.search).toBe('/?view=waiting')
  })

  it('shows "login failed" with a way to try again when the callback fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(userManager, 'signinRedirectCallback').mockRejectedValue(new Error('invalid_grant'))

    renderAt('/callback?code=abc&state=xyz')

    expect(await screen.findByRole('heading', { level: 1, name: 'Something went wrong' })).toBeInTheDocument()
    expect(screen.getByText('The login could not be completed. Try again.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Try again' })).toHaveAttribute('href', '/')
  })

  it('shows "page not found" for an unknown address', async () => {
    renderAt('/no-such-page')

    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
  })
})
