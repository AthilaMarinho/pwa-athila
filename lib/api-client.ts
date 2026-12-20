/**
 * Cliente da API do banco de dados (lado do navegador).
 *
 * Todas as chamadas são "melhor esforço": se a API estiver indisponível
 * (offline, banco não configurado), retornam null e o app continua
 * funcionando com os dados locais de demonstração.
 */
export async function api<T>(path: string, init?: RequestInit): Promise<T | null> {
  try {
    const response = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  }
}

export const apiPost = <T>(path: string, body?: unknown) =>
  api<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) })

export const apiPatch = <T>(path: string, body: unknown) =>
  api<T>(path, { method: 'PATCH', body: JSON.stringify(body) })

export const apiDelete = <T>(path: string) => api<T>(path, { method: 'DELETE' })

export interface ApiResult<T> {
  ok: boolean
  status: number
  data: T | null
  error?: string
  /** true quando a API nem respondeu (offline/servidor fora) */
  unreachable?: boolean
}

/** Como `api`, mas distingue erro da API (401/403...) de falha de rede. */
export async function apiResult<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  try {
    const response = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    })
    const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null
    return {
      ok: response.ok,
      status: response.status,
      data: response.ok ? data : null,
      error: data?.error,
    }
  } catch {
    return { ok: false, status: 0, data: null, unreachable: true }
  }
}
