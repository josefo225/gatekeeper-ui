import { User } from 'oidc-client-ts'
import { describe, expect, it } from 'vitest'
import { fakeUser } from '../test/auth.ts'
import { hasAdminRole } from './userManager.ts'

describe('hasAdminRole', () => {
  it('is true when the access token roles include ADMIN', () => {
    expect(hasAdminRole(fakeUser({ roles: ['USER', 'ADMIN'] }))).toBe(true)
  })

  it('is false without ADMIN', () => {
    expect(hasAdminRole(fakeUser({ roles: ['USER'] }))).toBe(false)
    expect(hasAdminRole(fakeUser({ roles: [] }))).toBe(false)
  })

  it('is false when the access token is not a JWT', () => {
    const user = new User({ access_token: 'opaque', token_type: 'Bearer', profile: fakeUser().profile })
    expect(hasAdminRole(user)).toBe(false)
  })
})
