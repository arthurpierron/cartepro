/**
 * Client HTTP minimal vers l'API back. Premier appel réseau réel du front —
 * jusqu'ici tout tournait sur des données mock. `credentials: 'include'` envoie
 * le cookie de session ; en dev, le proxy Vite (`vite.config.ts`) redirige
 * `/api` vers `http://localhost:3000`, donc pas de souci de CORS.
 */
export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, { ...init, credentials: 'include' })

  if (res.status === 204) return undefined as T

  const body = await res.json().catch(() => null)

  if (!res.ok) {
    const message = body && typeof body === 'object' && 'error' in body ? String(body.error) : `Erreur ${res.status}`
    throw new ApiError(res.status, message)
  }

  return body as T
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, data?: unknown) =>
    request<T>(path, {
      method: 'POST',
      ...(data !== undefined
        ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
        : {}),
    }),
}
