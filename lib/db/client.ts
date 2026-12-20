import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'

import * as schema from './schema'

/**
 * Cliente do banco (libSQL).
 *
 * - Desenvolvimento: sem variáveis de ambiente, usa o arquivo local
 *   `local.db` na raiz do projeto (criado por `pnpm db:setup`).
 * - Produção (Turso): defina DATABASE_URL (libsql://...) e
 *   DATABASE_AUTH_TOKEN nas variáveis de ambiente (ex.: Vercel).
 */
const url =
  process.env.DATABASE_URL ??
  (process.env.NODE_ENV === 'production' ? 'file:/tmp/smartmarket.db' : 'file:local.db')
const authToken = process.env.DATABASE_AUTH_TOKEN

export const libsql = createClient({ url, authToken })
export const db = drizzle(libsql, { schema })
export { schema }
