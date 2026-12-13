import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { completeStop } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['orderId'])
    await completeStop(String(body.orderId))
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
