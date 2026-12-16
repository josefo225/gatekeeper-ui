import type { RouteObject } from 'react-router'
import { HomePage } from './layout/HomePage.tsx'

/** Every route of the app. main.tsx builds the browser router from them; tests use a memory router. */
export const routes: RouteObject[] = [
  {
    path: '/',
    element: <HomePage />,
  },
]
