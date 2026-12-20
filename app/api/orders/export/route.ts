import { fail } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { exportOrdersCsv } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const user = await requireUser(request, ['admin', 'company'])
    const csv = await exportOrdersCsv(user)
    return new Response('﻿' + csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="pedidos.csv"',
      },
    })
  } catch (error) {
    return fail(error)
  }
}
