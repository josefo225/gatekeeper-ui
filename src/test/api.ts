import { vi } from 'vitest'

export function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

/** A page of `totalElements` items, as the paged endpoints answer (the content doesn't matter). */
export function pageOf(totalElements: number) {
  return { content: [], page: { size: 1, number: 0, totalElements, totalPages: totalElements } }
}

/** Answers every API call with the "waiting for access" count the layout loads. */
export function mockWaitingCount(count: number) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async () => jsonResponse(200, pageOf(count)))
}

/** The layout's own request: how many users wait for access. */
export function isWaitingCount(url: URL): boolean {
  return url.pathname.endsWith('/users') && url.searchParams.get('size') === '1'
}

/** Answers each API call with what `answer` gives for its URL (status 200, JSON). */
export function mockApi(answer: (url: URL) => unknown) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (input) => jsonResponse(200, answer(new URL(String(input)))))
}
