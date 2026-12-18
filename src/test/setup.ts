// Runs before every test file.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import { userManager } from '../auth/userManager.ts'

// Vitest globals are off, so Testing Library can't register its automatic cleanup.
afterEach(async () => {
  cleanup()
  // Every test starts logged out (the user lives in memory, shared by the tests of a file).
  await userManager.removeUser()
  vi.restoreAllMocks()
})
