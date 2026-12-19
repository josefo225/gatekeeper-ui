// The admin API's users, as INTEGRATION.md describes them (Admin API — users and grants).

/** An application as a grant names it. */
export type ApplicationRef = {
  code: string
  name: string
}

/** A user's access to one application, with their roles there. */
export type Grant = {
  application: ApplicationRef
  roles: string[]
  version: number
  createdAt: string
  updatedAt: string
  updatedBy: string
}

export type User = {
  id: string
  email: string
  name: string
  active: boolean
  passwordChangeRequired: boolean
  version: number
  createdAt: string
  updatedAt: string
  updatedBy: string
  access: Grant[]
}
