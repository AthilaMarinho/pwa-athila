import { migrate } from 'drizzle-orm/libsql/migrator'

import { db } from '../lib/db/client'

async function main() {
  await migrate(db, { migrationsFolder: './drizzle' })
  console.log('Migrações aplicadas com sucesso.')
}

main().catch((error) => {
  console.error('Falha ao aplicar migrações:', error)
  process.exit(1)
})
