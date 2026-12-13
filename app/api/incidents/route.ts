import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { reportIncident } from '@/lib/db/services'
import type { IncidentType } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['orderId', 'type'])
    await reportIncident(
      String(body.orderId),
      Number(body.driverId ?? 0),
      body.type as IncidentType,
      String(body.note ?? ''),
    )
    return ok({ ok: true }, 201)
  } catch (error) {
    return fail(error)
  }
}
