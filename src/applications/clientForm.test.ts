import { describe, expect, it } from 'vitest'
import { clientBody, listFieldError, parseUris, sameClientBody } from './clientForm.ts'

describe('clientForm', () => {
  it('reads one URI per line, trimming them and dropping empty lines', () => {
    expect(parseUris(' https://a.example/cb \r\n\n  \nhttp://localhost:5174/cb\n')).toEqual([
      'https://a.example/cb',
      'http://localhost:5174/cb',
    ])
  })

  it('reads the body of a client form, with openid and the checked scopes', () => {
    const form = new FormData()
    form.set('name', 'Web')
    form.set('redirectUris', 'https://a.example/cb')
    form.set('postLogoutRedirectUris', '')
    form.append('scopes', 'openid')
    form.append('scopes', 'email')

    expect(clientBody(form)).toEqual({
      name: 'Web',
      redirectUris: ['https://a.example/cb'],
      postLogoutRedirectUris: [],
      scopes: ['openid', 'email'],
    })
  })

  it('compares bodies regardless of the order of their lists', () => {
    const body = {
      name: 'Web',
      redirectUris: ['b', 'a'],
      postLogoutRedirectUris: [],
      scopes: ['openid', 'email'],
    }

    expect(sameClientBody(body, { ...body, redirectUris: ['a', 'b'], scopes: ['email', 'openid'] })).toBe(
      true,
    )
    expect(sameClientBody(body, { ...body, name: 'Web 2' })).toBe(false)
  })

  it("finds the API's error for a list or for one of its items", () => {
    const error = { code: 'Size', message: '', args: {} }

    expect(listFieldError({ redirectUris: error }, 'redirectUris')).toBe(error)
    expect(listFieldError({ 'redirectUris[1]': error }, 'redirectUris')).toBe(error)
    expect(listFieldError({ 'postLogoutRedirectUris[0]': error }, 'redirectUris')).toBeUndefined()
  })
})
