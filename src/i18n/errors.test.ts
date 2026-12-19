import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/ApiError.ts'
import { hasErrorMessage, hasFieldMessage, translateError, translateFieldError } from './errors.ts'

// Every code in INTEGRATION.md's tables (Error codes and translation): keep them in sync.
const errorCodes = [
  'request.validation',
  'request.invalidSort',
  'auth.unauthenticated',
  'auth.forbidden',
  'request.invalid',
  'user.notFound',
  'application.notFound',
  'access.notFound',
  'access.exists',
  'access.lastAdmin',
  'user.selfDeactivation',
  'application.codeTaken',
  'application.gatekeeperRequired',
  'application.inactive',
  'client.notFound',
  'client.clientIdTaken',
  'client.invalidRedirectUri',
  'client.invalidScope',
  'conflict.version',
  'conflict.data',
  'server.error',
]
const fieldCodes = ['NotBlank', 'NotNull', 'NotEmpty', 'Pattern', 'Size']

describe('error translation', () => {
  it.each(errorCodes)('has a message for the error code %s', (code) => {
    expect(hasErrorMessage(code)).toBe(true)
  })

  it.each(fieldCodes)('has a message for the field code %s', (code) => {
    expect(hasFieldMessage(code)).toBe(true)
  })

  it('translates by code and fills the args, never using the English detail', () => {
    const error = new ApiError({
      status: 422,
      code: 'access.exists',
      args: { applicationCode: 'mybudget' },
      requestId: 'req-1',
      detail: 'User already has access to mybudget',
    })

    expect(translateError(error)).toBe(
      'The user already has access to "mybudget": change their roles instead.',
    )
  })

  it('translates a network failure', () => {
    const error = new ApiError({ status: 0, code: 'network.unavailable', requestId: 'req-1' })

    expect(translateError(error)).toMatch(/could not be reached/)
  })

  it("falls back to gatekeeper's English text for an unknown code", () => {
    const error = new ApiError({
      status: 422,
      code: 'user.somethingNew',
      requestId: 'req-1',
      detail: 'Something new',
    })

    expect(translateError(error)).toBe('Something new')
  })

  it('falls back to the unexpected-error message for an unknown code without a text', () => {
    const error = new ApiError({ status: 422, code: 'user.somethingNew', requestId: 'req-1' })

    expect(translateError(error)).toMatch(/unexpected error/)
  })

  it('translates a field error with its limits', () => {
    expect(
      translateFieldError({
        code: 'Size',
        message: 'size must be between 12 and 128',
        args: { min: 12, max: 128 },
      }),
    ).toBe('Must be between 12 and 128 long.')
  })

  it("falls back to gatekeeper's English text for an unknown field code", () => {
    expect(
      translateFieldError({ code: 'Email', message: 'must be a well-formed email address', args: {} }),
    ).toBe('must be a well-formed email address')
  })
})
