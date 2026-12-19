import { describe, expect, it } from 'vitest'
import { parseRoles, rolesFieldError } from './roles.ts'

describe('parseRoles', () => {
  it('splits by commas, trims and drops empty entries', () => {
    expect(parseRoles(' USER, OWNER ,, ')).toEqual(['USER', 'OWNER'])
  })

  it('gives no roles for an empty field (the API answers NotEmpty)', () => {
    expect(parseRoles('  ')).toEqual([])
  })
})

describe('rolesFieldError', () => {
  const size = { code: 'Size', message: 'size must be between 1 and 50', args: { min: 1, max: 50 } }
  const notEmpty = { code: 'NotEmpty', message: 'must not be empty', args: {} }

  it('finds the error on the list', () => {
    expect(rolesFieldError({ roles: notEmpty })).toBe(notEmpty)
  })

  it('finds the error on one role', () => {
    expect(rolesFieldError({ 'roles[2]': size })).toBe(size)
  })

  it('ignores other fields', () => {
    expect(rolesFieldError({ applicationCode: notEmpty })).toBeUndefined()
  })
})
