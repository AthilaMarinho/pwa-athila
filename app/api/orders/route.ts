import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { createOrder, type NewOrderInput } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const user = await requireUser(request, ['admin', 'company'])
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['customer', 'address', 'neighborhood'])
    const order = await createOrder({
      customer: String(body.customer),
      customerPhone: String(body.customerPhone ?? ''),
      address: String(body.address),
      neighborhood: String(body.neighborhood),
      priority: (body.priority as NewOrderInput['priority']) ?? 'Normal',
      productType: (body.productType as NewOrderInput['productType']) ?? 'Comum',
      weight: Number(body.weight ?? 0),
      value: Number(body.value ?? 0),
      window: String(body.window ?? ''),
      notes: body.notes ? String(body.notes) : undefined,
      // Empresa só cria pedidos para si mesma.
      companyId:
        user.role === 'company'
          ? user.companyId
          : body.companyId
            ? String(body.companyId)
            : undefined,
    })
    return ok({ order }, 201)
  } catch (error) {
    return fail(error)
  }
}
