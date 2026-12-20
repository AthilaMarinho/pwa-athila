import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { DbError, recordDriverLocation } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const user = await requireUser(request, ['admin', 'delivery'])
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['lat', 'lng'])
    const driverId = user.role === 'delivery' ? user.driverId : Number(body.driverId)
    if (!driverId) throw new DbError('Entregador não identificado.', 403)
    const location = await recordDriverLocation(
      driverId,
      Number(body.lat),
      Number(body.lng),
      body.accuracy ? Number(body.accuracy) : undefined,
    )
    return ok({ location }, 201)
  } catch (error) {
    return fail(error)
  }
}
