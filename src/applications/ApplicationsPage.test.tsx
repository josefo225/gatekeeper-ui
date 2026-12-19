import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import type { Page } from '../api/types.ts'
import { routes } from '../routes.tsx'
import { isWaitingCount, mockApi, pageOf } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import type { Application } from './types.ts'

const application = (code: string, name: string, active = true): Application => ({
  code,
  name,
  active,
  version: 0,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
  updatedBy: 'system',
})
const gatekeeper = application('gatekeeper', 'gatekeeper')
const oldApp = application('old-app', 'Old App', false)

function applicationsPage(content: Application[], totalPages = 1): Page<Application> {
  return {
    content,
    page: { size: 20, number: 0, totalElements: content.length === 0 ? 0 : totalPages * 20, totalPages },
  }
}

/** Renders the app at `path`, answering the list with `page` (and gatekeeper's own page). */
async function renderApplicationsAt(path: string, page = applicationsPage([gatekeeper, oldApp])) {
  await logInAs()
  const listRequests: URL[] = []
  mockApi((url) => {
    if (isWaitingCount(url)) return pageOf(0)
    if (url.pathname.endsWith('/applications/gatekeeper')) return gatekeeper
    if (url.pathname.endsWith('/applications/gatekeeper/clients')) return []
    listRequests.push(url)
    return page
  })
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1, name: 'Applications' })
  return { router, listRequests }
}

const lastQuery = (requests: URL[]) => requests.at(-1)?.searchParams.toString()

describe('ApplicationsPage', () => {
  it('shows the applications with their code, name, status and creation date', async () => {
    await renderApplicationsAt('/applications')

    const rows = within(screen.getByRole('table', { name: 'Applications' })).getAllByRole('row')
    expect(
      within(rows[1])
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['gatekeeper', 'gatekeeper', 'Open', expect.stringContaining('2026')])
    expect(within(rows[2]).getAllByRole('cell')[2]).toHaveTextContent('Closed')
    await vi.waitFor(() => expect(document.title).toBe('Applications · gatekeeper admin'))
  })

  it('shows open applications by default, sorted by code', async () => {
    const { listRequests } = await renderApplicationsAt('/applications')

    expect(screen.getByRole('combobox', { name: 'Status' })).toHaveValue('true')
    expect(screen.getByRole('columnheader', { name: /Code/ })).toHaveAttribute('aria-sort', 'ascending')
    expect(lastQuery(listRequests)).toBe('active=true')
  })

  it('sends the filters, sort and page of the URL to the API', async () => {
    const { listRequests } = await renderApplicationsAt(
      '/applications?name=gate&active=any&page=1&sort=name,desc',
    )

    expect(lastQuery(listRequests)).toBe('name=gate&page=1&sort=name%2Cdesc')
  })

  it('reloads the list as soon as the status changes, keeping the name', async () => {
    const { router, listRequests } = await renderApplicationsAt('/applications?name=app&page=2')

    await userEvent.setup().selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'Closed only')

    await vi.waitFor(() =>
      expect(new URLSearchParams(router.state.location.search).get('active')).toBe('false'),
    )
    expect(lastQuery(listRequests)).toBe('name=app&active=false')
  })

  it('says no application matches when the list is empty', async () => {
    await renderApplicationsAt('/applications?name=zzz', applicationsPage([]))

    expect(screen.getByText('No applications match these filters.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('opens an application and goes back to the list as it was', async () => {
    const { router } = await renderApplicationsAt('/applications?name=gate&sort=name,asc')
    const user = userEvent.setup()

    await user.click(screen.getByRole('link', { name: 'gatekeeper' }))
    await screen.findByRole('heading', { level: 1, name: 'gatekeeper' })
    await user.click(screen.getByRole('link', { name: 'Back to applications' }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/applications'))
    expect(router.state.location.search).toBe('?name=gate&sort=name,asc')
  })
})
