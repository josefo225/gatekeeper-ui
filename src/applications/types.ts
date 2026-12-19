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
