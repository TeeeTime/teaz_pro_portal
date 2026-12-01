import { useAuth } from '@/auth'
import type { PortalLayout } from '@/tiles/layout'

/*
 * The user's customized portal, stored by the portal's own backend
 * (GET / PUT / DELETE /api/portal/layout, same origin). 404: never
 * customized, so the default applies — which is why nothing default is ever
 * stored: a user who resets is deleted, and follows the default as it
 * changes.
 *
 * In `npm run dev` without the backend running (Vite's proxy answers 502 /
 * 504, or the request fails), it falls back to localStorage, so the editor
 * still works on its own.
 */
const URL = '/api/portal/layout'
const DEV_KEY = 'teaz-portal-layout'

class Unreachable extends Error {}

async function request(method: 'GET' | 'PUT' | 'DELETE', body?: PortalLayout): Promise<Response> {
  const token = await useAuth().getToken()
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {}
  if (body) headers['Content-Type'] = 'application/json'
  let response: Response
  try {
    response = await fetch(URL, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch (error) {
    throw new Unreachable(String(error))
  }
  if (import.meta.env.DEV && (response.status === 502 || response.status === 504 || response.status === 500)) {
    throw new Unreachable(`${response.status}`)
  }
  return response
}

function devFallback<T>(error: unknown, fallback: () => T): T {
  if (import.meta.env.DEV && error instanceof Unreachable) {
    console.info('Portal backend not running; layout kept in localStorage.')
    return fallback()
  }
  throw error
}

/** The stored layout as-is (sanitize it before use), or null if the user never customized. */
export async function loadPortalLayout(): Promise<unknown | null> {
  try {
    const response = await request('GET')
    if (response.status === 404) return null
    if (!response.ok) throw new Error(`Loading the layout failed (${response.status})`)
    return await response.json()
  } catch (error) {
    return devFallback(error, () => {
      try {
        const stored = localStorage.getItem(DEV_KEY)
        return stored ? JSON.parse(stored) : null
      } catch {
        return null
      }
    })
  }
}

export async function savePortalLayout(layout: PortalLayout): Promise<void> {
  try {
    const response = await request('PUT', layout)
    if (!response.ok) throw new Error(`Saving the layout failed (${response.status})`)
  } catch (error) {
    devFallback(error, () => {
      try {
        localStorage.setItem(DEV_KEY, JSON.stringify(layout))
      } catch {
        // Private mode or storage full: nothing to keep it in.
      }
    })
  }
}

/** Back to the default layout: forgets the stored one. */
export async function deletePortalLayout(): Promise<void> {
  try {
    const response = await request('DELETE')
    if (!response.ok && response.status !== 404) throw new Error(`Resetting the layout failed (${response.status})`)
  } catch (error) {
    devFallback(error, () => {
      try {
        localStorage.removeItem(DEV_KEY)
      } catch {
        // Nothing stored then either.
      }
    })
  }
}
