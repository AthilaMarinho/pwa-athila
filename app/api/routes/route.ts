import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { createRoute } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['driverId', 'orderIds'])
    const route = await createRoute(
      Number(body.driverId),
      (body.orderIds as string[]).map(String),
      Boolean(body.optimized),
    )
    return ok({ route }, 201)
  } catch (error) {
    return fail(error)
  }
}
