import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { assertOrderAccess, reportIncident } from '@/lib/db/services'
import type { IncidentType } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const user = await requireUser(request, ['admin', 'delivery'])
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['orderId', 'type'])
    await assertOrderAccess(user, String(body.orderId))
    await reportIncident(
      String(body.orderId),
      user.role === 'delivery' ? (user.driverId ?? 0) : Number(body.driverId ?? 0),
      body.type as IncidentType,
      String(body.note ?? ''),
    )
    return ok({ ok: true }, 201)
  } catch (error) {
    return fail(error)
  }
}
