import { migrate } from 'drizzle-orm/libsql/migrator'

import { db } from './client'
import { users } from './schema'
import { seedDatabase } from './seed-db'

let ready: Promise<void> | null = null

/**
 * Garante tabelas (migrações) e dados demo na primeira chamada do processo.
 * Em produção sem DATABASE_URL, o banco é um arquivo temporário da
 * instância (demonstração online; dados resetam). Com Turso configurado,
 * o mesmo caminho cria as tabelas no banco definitivo.
 */
export function ensureDatabase(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      await migrate(db, { migrationsFolder: './drizzle' })
      const existing = await db.select({ id: users.id }).from(users).limit(1)
      if (existing.length === 0) await seedDatabase()
    })().catch((error) => {
      ready = null
      throw error
    })
  }
  return ready
}
