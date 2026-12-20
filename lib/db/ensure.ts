import { libsql, db } from './client'
import { MIGRATION_STATEMENTS } from './migrations-sql'
import { users } from './schema'
import { seedDatabase } from './seed-db'

let ready: Promise<void> | null = null

/**
 * Garante tabelas e dados demo na primeira chamada do processo.
 * Em produção sem DATABASE_URL, o banco é um arquivo temporário da
 * instância (demonstração online; dados resetam). Com Turso configurado,
 * o mesmo caminho cria as tabelas no banco definitivo.
 * As instruções são idempotentes: erros de "já existe" são ignorados.
 */
export function ensureDatabase(): Promise<void> {
  if (!ready) {
    ready = (async () => {
      for (const statement of MIGRATION_STATEMENTS) {
        try {
          await libsql.execute(statement)
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          if (!/already exists|duplicate column/i.test(message)) throw error
        }
      }
      const existing = await db.select({ id: users.id }).from(users).limit(1)
      if (existing.length === 0) await seedDatabase()
    })().catch((error) => {
      ready = null
      throw error
    })
  }
  return ready
}
