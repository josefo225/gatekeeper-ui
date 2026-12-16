import { render, screen } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { describe, expect, it } from 'vitest'
import { routes } from './routes.tsx'

describe('routes', () => {
  it('shows the home page with the configured gatekeeper URL', () => {
    render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/'] })} />)

    expect(screen.getByRole('heading', { level: 1, name: 'gatekeeper admin' })).toBeInTheDocument()
    expect(screen.getByText(/http:\/\/gatekeeper\.test/)).toBeInTheDocument()
  })
})
