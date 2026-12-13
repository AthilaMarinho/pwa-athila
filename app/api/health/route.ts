import { sql } from 'drizzle-orm'

import { fail, ok } from '@/lib/api-helpers'
import { db } from '@/lib/db/client'
import { orders } from '@/lib/db/schema'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const [{ total }] = await db
      .select({ total: sql<number>`count(*)` })
      .from(orders)
    return ok({ ok: true, database: 'conectado', orders: total })
  } catch (error) {
    return fail(error)
  }
}
