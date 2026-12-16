import { describe, expect, it } from 'vitest'
import { readConfig } from './config.ts'

describe('readConfig', () => {
  it('reads both settings', () => {
    expect(
      readConfig({ VITE_GATEKEEPER_URL: 'http://localhost:8081', VITE_CLIENT_ID: 'gatekeeper-admin' }),
    ).toEqual({ gatekeeperUrl: 'http://localhost:8081', clientId: 'gatekeeper-admin' })
  })

  it('removes trailing slashes and spaces from the URL', () => {
    expect(
      readConfig({ VITE_GATEKEEPER_URL: ' https://gatekeeper.example.com// ', VITE_CLIENT_ID: 'admin' })
        .gatekeeperUrl,
    ).toBe('https://gatekeeper.example.com')
  })

  it('fails when the URL is missing', () => {
    expect(() => readConfig({ VITE_CLIENT_ID: 'gatekeeper-admin' })).toThrow('VITE_GATEKEEPER_URL')
  })

  it('fails when the client id is blank', () => {
    expect(() => readConfig({ VITE_GATEKEEPER_URL: 'http://localhost:8081', VITE_CLIENT_ID: '  ' })).toThrow(
      'VITE_CLIENT_ID',
    )
  })
})
