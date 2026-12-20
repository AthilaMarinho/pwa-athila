import { NextResponse } from 'next/server'

import { SESSION_COOKIE } from './db/auth'
import { DbError } from './db/errors'

export { SESSION_COOKIE }

export const ok = (data: unknown, status = 200) => NextResponse.json(data, { status })

export function fail(error: unknown) {
  if (error instanceof DbError) {
    return NextResponse.json({ error: error.message }, { status: error.status })
  }
  console.error('[api]', error)
  return NextResponse.json(
    { error: 'Erro interno. Verifique se o banco foi criado com `pnpm db:setup`.' },
    { status: 500 },
  )
}

export async function readJson<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T
  } catch {
    throw new DbError('Corpo da requisição inválido (esperado JSON).')
  }
}

export function requireFields(body: Record<string, unknown>, fields: string[]) {
  for (const field of fields) {
    if (body[field] === undefined || body[field] === null || body[field] === '') {
      throw new DbError(`Campo obrigatório ausente: ${field}.`)
    }
  }
}

export function sessionCookie(token: string, expiresAt: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    expires: new Date(expiresAt),
    secure: process.env.NODE_ENV === 'production',
  }
}
