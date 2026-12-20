import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { assertOrderAccess, setOrderStatus } from '@/lib/db/services'
import type { OrderStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(request)
    const { id } = await params
    await assertOrderAccess(user, id)
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['status'])
    await setOrderStatus(id, body.status as OrderStatus)
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
