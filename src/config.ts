export type Config = {
  /** gatekeeper's issuer URL, also the base URL of its API. */
  gatekeeperUrl: string
  /** This app's OAuth2 client id, registered in gatekeeper. */
  clientId: string
}

type Env = {
  VITE_GATEKEEPER_URL?: string
  VITE_CLIENT_ID?: string
}

/** Reads the settings and fails at once if one is missing (see README, Deploy). */
export function readConfig(env: Env): Config {
  return {
    gatekeeperUrl: required('VITE_GATEKEEPER_URL', env.VITE_GATEKEEPER_URL).replace(/\/+$/, ''),
    clientId: required('VITE_CLIENT_ID', env.VITE_CLIENT_ID),
  }
}

function required(name: string, value: string | undefined): string {
  const trimmed = value?.trim()
  if (!trimmed) {
    throw new Error(`Missing setting ${name}: set it in .env.development or at build time (see README).`)
  }
  return trimmed
}

export const config = readConfig(import.meta.env)
