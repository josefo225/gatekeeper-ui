import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it, vi } from 'vitest'
import { routes } from '../routes.tsx'
import { isWaitingCount, jsonResponse, mockApiRequests, pageOf, type ApiRequest } from '../test/api.ts'
import { logInAs } from '../test/auth.ts'
import type { User } from './types.ts'

const PASSWORD = 'temporary-pass-1'

const newUser: User = {
  id: 'u-new',
  email: 'nora@example.com',
  name: 'Nora',
  active: true,
  passwordChangeRequired: true,
  version: 0,
  createdAt: '2026-12-18T10:00:00Z',
  updatedAt: '2026-12-18T10:00:00Z',
  updatedBy: 'user-1',
  access: [],
}

const problem = (status: number, body: object) => jsonResponse(status, { requestId: 'req-1', ...body })

/** Opens /users/new; the POST is answered by `create`, the new user's page by `newUser`. */
async function renderNewUserPage(create: (request: ApiRequest) => unknown) {
  await logInAs()
  const requests = mockApiRequests((request) => {
    const path = request.url.pathname.replace('/api/v1', '')
    if (request.method === 'POST') return create(request)
    if (isWaitingCount(request.url)) return pageOf(0)
    if (path === '/applications') return pageOf(0)
    if (path === `/users/${newUser.id}`) return newUser
    return problem(404, { code: 'user.notFound', args: { id: path.split('/').pop() } })
  })
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/users/new'] })} />)
  await screen.findByRole('heading', { level: 1, name: 'New user' })
  return requests
}

async function fillIn(user: ReturnType<typeof userEvent.setup>, confirm = PASSWORD) {
  await user.type(screen.getByLabelText('Email'), 'nora@example.com')
  await user.type(screen.getByLabelText('Name'), 'Nora')
  await user.type(screen.getByLabelText('Temporary password'), PASSWORD)
  await user.type(screen.getByLabelText('Repeat the temporary password'), confirm)
  await user.click(screen.getByRole('button', { name: 'Create user' }))
}

const posts = (requests: ApiRequest[]) =>
  requests.filter((request) => request.method === 'POST').map((request) => request.body)

describe('NewUserPage', () => {
  it('is opened from the users list', async () => {
    await logInAs()
    mockApiRequests(() => pageOf(0))
    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/users'] })} />)
    const user = userEvent.setup()

    await user.click(await screen.findByRole('link', { name: 'New user' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'New user' })).toBeInTheDocument()
    await vi.waitFor(() => expect(document.title).toBe('New user · Users · gatekeeper admin'))
    await user.click(screen.getByRole('link', { name: 'Back to users' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Users' })).toBeInTheDocument()
  })

  it('creates the user and opens their page', async () => {
    const requests = await renderNewUserPage(() => jsonResponse(201, newUser))
    const user = userEvent.setup()

    expect(screen.getByLabelText('Temporary password')).toHaveValue('')
    await fillIn(user)

    expect(await screen.findByRole('heading', { level: 1, name: 'Nora' })).toBeInTheDocument()
    expect(
      screen.getByText('Nora is created. Grant them access to an application below.'),
    ).toBeInTheDocument()
    expect(posts(requests)).toEqual([
      { email: 'nora@example.com', name: 'Nora', temporaryPassword: PASSWORD },
    ])
  })

  it("doesn't send when the two passwords differ, and clears only them", async () => {
    const requests = await renderNewUserPage(() => jsonResponse(201, newUser))
    const user = userEvent.setup()

    await fillIn(user, `${PASSWORD}x`)

    expect(screen.getByText('The two passwords are not the same. Type them again.')).toBeInTheDocument()
    expect(screen.getByLabelText('Temporary password')).toHaveValue('')
    expect(screen.getByLabelText('Repeat the temporary password')).toHaveValue('')
    expect(screen.getByLabelText('Email')).toHaveValue('nora@example.com')
    expect(screen.getByLabelText('Name')).toHaveValue('Nora')
    expect(posts(requests)).toEqual([])
  })

  it('shows user.emailTaken, keeping the email and name but not the password', async () => {
    await renderNewUserPage(() =>
      problem(422, { code: 'user.emailTaken', args: { email: 'nora@example.com' } }),
    )
    const user = userEvent.setup()

    await fillIn(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Another user already has the email nora@example.com.',
    )
    expect(screen.getByLabelText('Email')).toHaveValue('nora@example.com')
    expect(screen.getByLabelText('Temporary password')).toHaveValue('')
  })

  it("shows the API's field errors next to their fields", async () => {
    await renderNewUserPage(() =>
      problem(400, {
        code: 'request.validation',
        errors: {
          name: { code: 'NotBlank' },
          temporaryPassword: { code: 'Size', args: { min: 12, max: 128 } },
        },
      }),
    )
    const user = userEvent.setup()

    await fillIn(user)

    expect(await screen.findByText('Required.')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Must be between 12 and 128 long.')).toBeInTheDocument()
    expect(screen.getByLabelText('Temporary password')).toHaveAttribute('aria-invalid', 'true')
  })
})
