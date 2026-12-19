import { waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { userManager } from '../auth/userManager.ts'
import { fakeUser, logInAs } from '../test/auth.ts'
import { api } from './api.ts'
import { ApiError } from './ApiError.ts'

const base = 'http://gatekeeper.test/api/v1'

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function mockFetch(...responses: Response[]) {
  const fetchMock = vi.spyOn(globalThis, 'fetch')
  for (const response of responses) {
    fetchMock.mockResolvedValueOnce(response)
  }
  return fetchMock
}

function sentRequest(fetchMock: ReturnType<typeof mockFetch>, call = 0) {
  const [url, init] = fetchMock.mock.calls[call]
  return { url: String(url), init: init ?? {}, headers: new Headers(init?.headers) }
}

async function apiErrorFrom(promise: Promise<unknown>): Promise<ApiError> {
  const error = await promise.catch((caught: unknown) => caught)
  if (!(error instanceof ApiError)) {
    throw new Error(`Expected an ApiError, got ${String(error)}`)
  }
  return error
}

describe('api', () => {
  beforeEach(async () => {
    await logInAs(fakeUser())
  })

  it('sends a GET with the token, a request id and the query, and reads the JSON', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { content: [] }))
    const user = await userManager.getUser()

    const data = await api.get('/users', { query: { name: 'ana', active: true, email: '', page: undefined } })

    expect(data).toEqual({ content: [] })
    const { url, init, headers } = sentRequest(fetchMock)
    expect(url).toBe(`${base}/users?name=ana&active=true`)
    expect(init.method).toBe('GET')
    expect(headers.get('Authorization')).toBe(`Bearer ${user?.access_token}`)
    expect(headers.get('X-Request-Id')).toMatch(/^[0-9a-f-]{36}$/)
    expect(headers.get('Content-Type')).toBeNull()
    expect(init.body).toBeUndefined()
  })

  it('sends a new request id with every request', async () => {
    const fetchMock = mockFetch(jsonResponse(200, {}), jsonResponse(200, {}))

    await api.get('/users')
    await api.get('/users')

    expect(sentRequest(fetchMock, 0).headers.get('X-Request-Id')).not.toBe(
      sentRequest(fetchMock, 1).headers.get('X-Request-Id'),
    )
  })

  it('sends the body as JSON', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { active: false }))

    await api.patch('/users/u1/active', { active: false, version: 3 })

    const { init, headers } = sentRequest(fetchMock)
    expect(init.method).toBe('PATCH')
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(init.body).toBe('{"active":false,"version":3}')
  })

  it('accepts an empty answer to a DELETE', async () => {
    const fetchMock = mockFetch(new Response(null, { status: 204 }))

    await expect(api.delete('/users/u1/access/mybudget')).resolves.toBeUndefined()
    expect(sentRequest(fetchMock).init.method).toBe('DELETE')
  })

  it('passes the signal, so leaving the page cancels the request', async () => {
    const fetchMock = mockFetch(jsonResponse(200, {}))
    const controller = new AbortController()

    await api.get('/users', { signal: controller.signal })

    expect(sentRequest(fetchMock).init.signal).toBe(controller.signal)
  })

  it('turns a Problem Details answer into an ApiError', async () => {
    mockFetch(
      jsonResponse(422, {
        status: 422,
        detail: 'User already has access to mybudget',
        code: 'access.exists',
        args: { applicationCode: 'mybudget' },
        requestId: 'req-1',
      }),
    )

    const error = await apiErrorFrom(api.post('/users/u1/access', { applicationCode: 'mybudget' }))

    expect(error).toMatchObject({
      status: 422,
      code: 'access.exists',
      args: { applicationCode: 'mybudget' },
      requestId: 'req-1',
      detail: 'User already has access to mybudget',
      fieldErrors: {},
    })
  })

  it('reads the field errors of a validation error', async () => {
    mockFetch(
      jsonResponse(400, {
        code: 'request.validation',
        requestId: 'req-2',
        errors: {
          name: { code: 'NotBlank', message: 'must not be blank' },
          temporaryPassword: {
            code: 'Size',
            message: 'size must be between 12 and 128',
            args: { min: 12, max: 128 },
          },
        },
      }),
    )

    const error = await apiErrorFrom(api.put('/users/u1/password', {}))

    expect(error.fieldErrors).toEqual({
      name: { code: 'NotBlank', message: 'must not be blank', args: {} },
      temporaryPassword: {
        code: 'Size',
        message: 'size must be between 12 and 128',
        args: { min: 12, max: 128 },
      },
    })
  })

  it('uses its own request id and a code from the status when the body is not Problem Details', async () => {
    const fetchMock = mockFetch(new Response('<html>Bad gateway</html>', { status: 502 }))

    const error = await apiErrorFrom(api.get('/users'))

    expect(error).toMatchObject({ status: 502, code: 'server.error', detail: undefined })
    expect(error.requestId).toBe(sentRequest(fetchMock).headers.get('X-Request-Id'))
  })

  it('logs a code without a translation', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mockFetch(jsonResponse(422, { code: 'user.somethingNew', requestId: 'req-3' }))

    await apiErrorFrom(api.get('/users'))

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('user.somethingNew'))
  })

  it('fails with network.unavailable when gatekeeper cannot be reached', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))

    const error = await apiErrorFrom(api.get('/users'))

    expect(error).toMatchObject({ status: 0, code: 'network.unavailable' })
    expect(error.requestId).toMatch(/^[0-9a-f-]{36}$/)
  })

  it('lets a cancelled request fail as cancelled', async () => {
    const controller = new AbortController()
    controller.abort()
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new DOMException('Aborted', 'AbortError'))

    await expect(api.get('/users', { signal: controller.signal })).rejects.toThrow('Aborted')
  })

  it('on a 401 renews the token once and repeats the request with the new one', async () => {
    const renewed = fakeUser()
    const signinSilent = vi.spyOn(userManager, 'signinSilent').mockResolvedValue(renewed)
    const fetchMock = mockFetch(
      jsonResponse(401, { code: 'auth.unauthenticated' }),
      jsonResponse(200, { id: 'u1' }),
    )

    await expect(api.get('/users/u1')).resolves.toEqual({ id: 'u1' })

    expect(signinSilent).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(sentRequest(fetchMock, 1).headers.get('Authorization')).toBe(`Bearer ${renewed.access_token}`)
  })

  it('sends the admin to the login when the renewal fails', async () => {
    vi.spyOn(userManager, 'signinSilent').mockRejectedValue(new Error('invalid_grant'))
    const signinRedirect = vi.spyOn(userManager, 'signinRedirect').mockResolvedValue()
    const fetchMock = mockFetch(jsonResponse(401, { code: 'auth.unauthenticated' }))

    void api.get('/users')

    await waitFor(() => expect(signinRedirect).toHaveBeenCalledWith({ state: '/' }))
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('sends the admin to the login when the renewed token is refused too', async () => {
    vi.spyOn(userManager, 'signinSilent').mockResolvedValue(fakeUser())
    const signinRedirect = vi.spyOn(userManager, 'signinRedirect').mockResolvedValue()
    mockFetch(
      jsonResponse(401, { code: 'auth.unauthenticated' }),
      jsonResponse(401, { code: 'auth.unauthenticated' }),
    )

    void api.get('/users')

    await waitFor(() => expect(signinRedirect).toHaveBeenCalledOnce())
  })

  it('on a 403 renews the token (to read the current roles) and fails with auth.forbidden', async () => {
    const signinSilent = vi
      .spyOn(userManager, 'signinSilent')
      .mockResolvedValue(fakeUser({ roles: ['USER'] }))
    const fetchMock = mockFetch(jsonResponse(403, { code: 'auth.forbidden', requestId: 'req-4' }))

    const error = await apiErrorFrom(api.get('/users'))

    expect(error).toMatchObject({ status: 403, code: 'auth.forbidden' })
    expect(signinSilent).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})
