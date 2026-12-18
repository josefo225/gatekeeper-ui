import { describe, expect, it } from 'vitest'
import { t } from './t.ts'

describe('t', () => {
  it('returns the message for a key', () => {
    expect(t('auth.logout')).toBe('Log out')
  })

  it('fills the placeholders', () => {
    expect(t('auth.notAdmin.text', { email: 'bob@example.com' })).toMatch(/^bob@example\.com does not have/)
  })

  it('leaves a placeholder without an argument as it is', () => {
    expect(t('auth.notAdmin.text')).toMatch(/^\{email\} does not have/)
  })
})
