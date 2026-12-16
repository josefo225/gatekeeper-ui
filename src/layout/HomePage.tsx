import { config } from '../config.ts'

// TEMPORARY: placeholder until the "Layout and navigation" and "Users list" features give the
// app its real home page (the users waiting for access).
export function HomePage() {
  return (
    <main>
      <h1>gatekeeper admin</h1>
      <p>Connects to gatekeeper at {config.gatekeeperUrl}.</p>
    </main>
  )
}
