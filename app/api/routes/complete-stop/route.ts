import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { assertOrderAccess, completeStop } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const user = await requireUser(request, ['admin', 'delivery'])
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['orderId'])
    await assertOrderAccess(user, String(body.orderId))
    await completeStop(String(body.orderId), {
      proofCode: body.proofCode ? String(body.proofCode) : undefined,
      paymentStatus: body.paymentStatus as 'Pendente' | 'Pago' | 'Na entrega' | undefined,
      paymentMethod: body.paymentMethod ? String(body.paymentMethod) : undefined,
    })
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
