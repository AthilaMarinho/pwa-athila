import { seedDatabase } from '../lib/db/seed-db'

seedDatabase()
  .then((counts) => console.log('Seed concluído:', counts))
  .catch((error) => {
    console.error('Falha no seed:', error)
    process.exit(1)
  })
