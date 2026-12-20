import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { resolveIncident } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    await requireUser(request, ['admin'])
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['orderId'])
    await resolveIncident(String(body.orderId), {
      reassignTo: body.reassignTo ? Number(body.reassignTo) : undefined,
      etaMin: body.etaMin ? Number(body.etaMin) : undefined,
      note: String(body.note ?? ''),
    })
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
