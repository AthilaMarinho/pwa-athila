import { createHash } from 'node:crypto'

import { eq } from 'drizzle-orm'

import type { Role } from '../types'
import { db } from './client'
import { ensureDatabase } from './ensure'
import { sessions, users } from './schema'
import { DbError } from './errors'

export interface AuthUser {
  id: string
  email: string
  name: string
  role: Role
  companyId?: string
  driverId?: number
}

export const SESSION_COOKIE = 'smartmarket_session'

function tokenFromRequest(request: Request): string | null {
  const cookie = request.headers.get('cookie') ?? ''
  for (const part of cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=')
    if (name === SESSION_COOKIE) return decodeURIComponent(rest.join('='))
  }
  return null
}

/** Resolve o usuário da sessão (cookie httpOnly) ou null se não autenticado. */
export async function getAuthUser(request: Request): Promise<AuthUser | null> {
  await ensureDatabase()
  const token = tokenFromRequest(request)
  if (!token) return null
  const tokenHash = createHash('sha256').update(token).digest('hex')
  const [row] = await db
    .select({ session: sessions, user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1)
  if (!row) return null
  if (new Date(row.session.expiresAt).getTime() < Date.now()) {
    await db.delete(sessions).where(eq(sessions.id, row.session.id))
    return null
  }
  return {
    id: row.user.id,
    email: row.user.email,
    name: row.user.name,
    role: row.user.role,
    companyId: row.user.companyId ?? undefined,
    driverId: row.user.driverId ?? undefined,
  }
}

/** Exige login e, opcionalmente, um dos papéis informados. */
export async function requireUser(request: Request, roles?: Role[]): Promise<AuthUser> {
  const user = await getAuthUser(request)
  if (!user) throw new DbError('Faça login para continuar.', 401)
  if (roles && !roles.includes(user.role)) {
    throw new DbError('Seu perfil não tem permissão para esta ação.', 403)
  }
  return user
}

export async function destroySession(request: Request) {
  const token = tokenFromRequest(request)
  if (!token) return
  const tokenHash = createHash('sha256').update(token).digest('hex')
  await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash))
}
