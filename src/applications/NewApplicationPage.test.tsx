import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { isWaitingCount, jsonResponse, mockApiRequests, pageOf, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import type { Application } from './types.ts'

const notes: Application = {
  code: 'notes',
  name: 'Notes',
  active: true,
  version: 0,
  createdAt: '2026-12-18T10:00:00Z',
  updatedAt: '2026-12-18T10:00:00Z',
  updatedBy: 'user-1',
}

const problem = (status: number, body: object) => jsonResponse(status, { requestId: 'req-1', ...body })

/** Opens /applications/new; the POST is answered by `create`, the new application's page by `notes`. */
async function renderNewApplicationPage(create: (request: ApiRequest) => unknown) {
  await logInAs()
  const requests = mockApiRequests((request) => {
    if (request.method === 'POST') return create(request)
    if (isWaitingCount(request.url)) return pageOf(0)
    if (request.url.pathname.endsWith('/applications/notes')) return notes
    if (request.url.pathname.endsWith('/applications/notes/clients')) return []
    return pageOf(0)
  })
  const router = createMemoryRouter(routes, { initialEntries: ['/applications/new'] })
  render(<RouterProvider router={router} />)
  await screen.findByRole('heading', { level: 1, name: 'New application' })
  return { requests, router }
}

async function fillIn(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Code'), 'notes')
  await user.type(screen.getByLabelText('Name'), 'Notes')
  await user.click(screen.getByRole('button', { name: 'Create application' }))
}

describe('NewApplicationPage', () => {
  it('is opened from the applications list and goes back to it', async () => {
    await logInAs()
    mockApiRequests(() => pageOf(0))
    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/applications'] })} />)
    const user = userEvent.setup()

    await user.click(await screen.findByRole('link', { name: 'New application' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'New application' })).toBeInTheDocument()
    await vi.waitFor(() => expect(document.title).toBe('New application · Applications · gatekeeper admin'))
    expect(screen.getByText(/It cannot be changed later/)).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Back to applications' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Applications' })).toBeInTheDocument()
  })

  it('creates the application and opens its page with a confirmation', async () => {
    const { requests, router } = await renderNewApplicationPage(() => jsonResponse(201, notes))
    const user = userEvent.setup()

    await fillIn(user)

    expect(await screen.findByRole('heading', { level: 1, name: 'Notes' })).toBeInTheDocument()
    expect(screen.getByText('The application Notes is created.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/applications/notes')
    expect(requests.filter((request) => request.method === 'POST').map((request) => request.body)).toEqual([
      { code: 'notes', name: 'Notes' },
    ])
  })

  it('shows application.codeTaken, keeping what was typed', async () => {
    await renderNewApplicationPage(() =>
      problem(422, { code: 'application.codeTaken', args: { code: 'notes' } }),
    )
    const user = userEvent.setup()

    await fillIn(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An application with the code "notes" already exists.',
    )
    expect(screen.getByLabelText('Code')).toHaveValue('notes')
  })

  it("shows the API's field errors next to their fields", async () => {
    await renderNewApplicationPage(() =>
      problem(400, {
        code: 'request.validation',
        errors: { code: { code: 'Pattern' }, name: { code: 'NotBlank' } },
      }),
    )
    const user = userEvent.setup()

    await fillIn(user)

    expect(await screen.findByText('The format is not valid.')).toBeInTheDocument()
    expect(screen.getByLabelText('Code')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Required.')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
  })
})
