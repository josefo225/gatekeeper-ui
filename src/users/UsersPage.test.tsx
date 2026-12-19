import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import type { Page } from '../api/types.ts'
import { routes } from '../routes.tsx'
import { isWaitingCount, jsonResponse, mockApi, pageOf } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import type { User } from './types.ts'

const ana: User = {
  id: 'u-ana',
  email: 'ana@example.com',
  name: 'Ana',
  active: true,
  passwordChangeRequired: true,
  version: 3,
  createdAt: '2026-12-15T10:00:00Z',
  updatedAt: '2026-12-15T10:00:00Z',
  updatedBy: 'system',
  access: [
    {
      application: { code: 'mybudget', name: 'My Budget' },
      roles: ['USER', 'OWNER'],
      version: 0,
      createdAt: '2026-12-15T10:00:00Z',
      updatedAt: '2026-12-15T10:00:00Z',
      updatedBy: 'u-admin',
    },
  ],
}
const bob: User = {
  ...ana,
  id: 'u-bob',
  email: 'bob@example.com',
  name: 'Bob',
  active: false,
  passwordChangeRequired: false,
  access: [],
}

function usersPage(content: User[], number = 0, totalPages = 1): Page<User> {
  const totalElements = content.length === 0 ? 0 : totalPages * 20
  return {
    content,
    page: { size: 20, number, totalElements, totalPages: content.length === 0 ? 0 : totalPages },
  }
}

/** Renders the app at `path`, answering the users list with `page`; returns the list requests. */
async function renderUsersAt(path: string, page: Page<User> = usersPage([ana, bob])) {
  await logInAs()
  const listRequests: URL[] = []
  mockApi((url) => {
    if (isWaitingCount(url)) return pageOf(1)
    listRequests.push(url)
    return page
  })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1 })
  return { router, listRequests }
}

const lastQuery = (requests: URL[]) => requests.at(-1)?.searchParams.toString()

describe('UsersPage', () => {
  it('shows the users with their status, applications and roles, password flag and creation date', async () => {
    await renderUsersAt('/users')

    expect(screen.getByRole('heading', { level: 1, name: 'Users' })).toBeInTheDocument()
    const rows = within(screen.getByRole('table', { name: 'Users' })).getAllByRole('row')
    expect(rows).toHaveLength(3)
    const anaCells = within(rows[1]).getAllByRole('cell')
    expect(anaCells.map((cell) => cell.textContent)).toEqual([
      'Ana',
      'ana@example.com',
      'Active',
      'My Budget: USER, OWNER',
      'Yes',
      expect.stringContaining('2026'),
    ])
    expect(within(anaCells[5]).getByText(/2026/)).toHaveAttribute('dateTime', '2026-12-15T10:00:00Z')
    expect(
      within(rows[2])
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['Bob', 'bob@example.com', 'Inactive', 'None', '', expect.stringContaining('2026')])
  })

  it('sends the filters, view, sort and page of the URL to the API, leaving out empty ones', async () => {
    const { listRequests } = await renderUsersAt(
      '/users?name=an&email=&active=true&hasAccess=false&page=2&sort=email,desc&size=50',
    )

    expect(lastQuery(listRequests)).toBe(
      'name=an&active=true&hasAccess=false&page=2&size=50&sort=email%2Cdesc',
    )
  })

  it('has a "waiting for access" view, with its own heading and empty state', async () => {
    const { listRequests } = await renderUsersAt('/users?hasAccess=false', usersPage([]))

    expect(screen.getByRole('heading', { level: 1, name: 'Waiting for access' })).toBeInTheDocument()
    expect(screen.getByText('Nobody is waiting for access.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Pages' })).not.toBeInTheDocument()
    const views = within(screen.getByRole('navigation', { name: 'Views' }))
    expect(views.getByRole('link', { name: 'Waiting for access' })).toHaveAttribute('aria-current', 'page')
    expect(views.getByRole('link', { name: 'All users' })).not.toHaveAttribute('aria-current')
    // Active users only by default.
    expect(lastQuery(listRequests)).toBe('active=true&hasAccess=false')
  })

  it('shows active users by default', async () => {
    const { listRequests } = await renderUsersAt('/users')

    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('true')
    expect(lastQuery(listRequests)).toBe('active=true')
  })

  it('shows every status with "Any status"', async () => {
    const { listRequests } = await renderUsersAt('/users?active=any')

    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('any')
    expect(lastQuery(listRequests)).toBe('')
  })

  it('reloads the list as soon as the status changes, keeping the other filters', async () => {
    const { router, listRequests } = await renderUsersAt('/users?name=ana&sort=email,asc&page=2')

    await userEvent.setup().selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Any status')

    await vi.waitFor(() =>
      expect(new URLSearchParams(router.state.location.search).get('active')).toBe('any'),
    )
    expect(new URLSearchParams(router.state.location.search).get('page')).toBeNull()
    expect(lastQuery(listRequests)).toBe('name=ana&sort=email%2Casc')
  })

  it('goes back from a user to the list as it was', async () => {
    await logInAs()
    mockApi((url) => {
      if (isWaitingCount(url)) return pageOf(1)
      if (url.pathname.endsWith('/users/u-ana')) return ana
      if (url.pathname.endsWith('/applications')) return pageOf(0)
      return usersPage([ana, bob])
    })
    const router = createMemoryRouter(routes, { initialEntries: ['/users?name=an&sort=email,asc&page=1'] })
    render(<RouterProvider router={router} />)
    const user = userEvent.setup()

    await user.click(await screen.findByRole('link', { name: 'Ana' }))
    await screen.findByRole('heading', { level: 1, name: 'Ana' })
    await user.click(screen.getByRole('link', { name: 'Back to users' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/users'))
    expect(router.state.location.search).toBe('?name=an&sort=email,asc&page=1')
  })

  it('names the browser tab after the view', async () => {
    await renderUsersAt('/users?hasAccess=false')

    await vi.waitFor(() => expect(document.title).toBe('Waiting for access · gatekeeper admin'))
  })

  it('says no user matches when a filtered list is empty', async () => {
    await renderUsersAt('/users?name=zzz', usersPage([]))

    expect(screen.getByText('No users match these filters.')).toBeInTheDocument()
  })

  it('searches with the filters, keeping the view and the sort and going back to the first page', async () => {
    const { router, listRequests } = await renderUsersAt('/users?hasAccess=false&sort=email,asc&page=3')
    const user = userEvent.setup()

    await user.type(screen.getByRole('searchbox', { name: 'Name' }), 'ana')
    await user.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Inactive only')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    await vi.waitFor(() => expect(router.state.location.search).toContain('name=ana'))
    const params = new URLSearchParams(router.state.location.search)
    expect(params.get('hasAccess')).toBe('false')
    expect(params.get('sort')).toBe('email,asc')
    expect(params.get('active')).toBe('false')
    expect(params.get('page')).toBeNull()
    expect(lastQuery(listRequests)).toBe('name=ana&active=false&hasAccess=false&sort=email%2Casc')
  })

  it('shows the current filters in the form and clears them, keeping the view', async () => {
    const { router } = await renderUsersAt('/users?hasAccess=false&name=ana&active=true')
    expect(screen.getByRole('searchbox', { name: 'Name' })).toHaveValue('ana')
    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('true')

    await userEvent.setup().click(screen.getByRole('link', { name: 'Clear filters' }))

    await vi.waitFor(() => expect(router.state.location.search).toBe('?hasAccess=false'))
    // The form is a new one for the new URL, with empty fields (once React has drawn it).
    await vi.waitFor(() => expect(screen.getByRole('searchbox', { name: 'Name' })).toHaveValue(''))
  })

  it('sorts by a column and reverses the order on a second click', async () => {
    const { router } = await renderUsersAt('/users?page=2')
    const user = userEvent.setup()
    // Without a sort in the URL, the API's default: name, ascending.
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute('aria-sort', 'ascending')
    expect(screen.getByRole('columnheader', { name: /Email/ })).not.toHaveAttribute('aria-sort')

    await user.click(screen.getByRole('link', { name: 'Email' }))
    await vi.waitFor(() => expect(router.state.location.search).toBe('?sort=email%2Casc'))
    // The router's address changes just before React draws the page: wait for the page too.
    await vi.waitFor(() =>
      expect(screen.getByRole('columnheader', { name: /Email/ })).toHaveAttribute('aria-sort', 'ascending'),
    )

    await user.click(screen.getByRole('link', { name: 'Email' }))
    await vi.waitFor(() => expect(router.state.location.search).toBe('?sort=email%2Cdesc'))
    await vi.waitFor(() =>
      expect(screen.getByRole('columnheader', { name: /Email/ })).toHaveAttribute('aria-sort', 'descending'),
    )
  })

  it('pages through the list, keeping the filters', async () => {
    await renderUsersAt('/users?name=a&page=1', usersPage([ana], 1, 3))

    const pages = within(screen.getByRole('navigation', { name: 'Pages' }))
    expect(pages.getByText('Page 2 of 3 · 60 in total')).toBeInTheDocument()
    expect(pages.getByRole('link', { name: 'Previous' })).toHaveAttribute('href', '/users?name=a&page=0')
    expect(pages.getByRole('link', { name: 'Next' })).toHaveAttribute('href', '/users?name=a&page=2')
  })

  it('has no "previous" on the first page and no "next" on the last', async () => {
    await renderUsersAt('/users', usersPage([ana], 0, 1))

    const pages = within(screen.getByRole('navigation', { name: 'Pages' }))
    expect(pages.queryByRole('link', { name: 'Previous' })).not.toBeInTheDocument()
    expect(pages.queryByRole('link', { name: 'Next' })).not.toBeInTheDocument()
  })

  it('shows an API refusal (e.g. an unknown sort) on the error page with its error id', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await logInAs()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      isWaitingCount(new URL(String(input)))
        ? jsonResponse(200, pageOf(0))
        : jsonResponse(400, {
            code: 'request.invalidSort',
            args: { property: 'shoeSize' },
            requestId: 'req-sort',
          }),
    )

    render(
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/users?sort=shoeSize'] })} />,
    )

    expect(await screen.findByRole('alert')).toHaveTextContent('The list cannot be sorted by "shoeSize".')
    expect(screen.getByRole('alert')).toHaveTextContent('Error id: req-sort')
  })
})
