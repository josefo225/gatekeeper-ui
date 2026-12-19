// The admin API's applications, as INTEGRATION.md describes them (Admin API — applications).

export type Application = {
  code: string
  name: string
  active: boolean
  version: number
  createdAt: string
  updatedAt: string
  updatedBy: string
}

/** The scopes a client may ask for; `openid` is always one of them. */
export type Scope = 'openid' | 'profile' | 'email'

/** An OAuth2 client of an application (public, PKCE). No version: the last change wins. */
export type Client = {
  clientId: string
  name: string
  redirectUris: string[]
  postLogoutRedirectUris: string[]
  scopes: Scope[]
  application: { code: string; name: string }
  createdAt: string
}
