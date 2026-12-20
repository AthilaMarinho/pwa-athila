import { fail, ok } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { assertRouteAccess, startRoute } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(request, ['admin', 'delivery'])
    const { id } = await params
    await assertRouteAccess(user, id)
    await startRoute(id)
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
