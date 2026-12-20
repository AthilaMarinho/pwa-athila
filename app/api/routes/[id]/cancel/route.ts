import { fail, ok } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { cancelRoute } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireUser(request, ['admin'])
    const { id } = await params
    await cancelRoute(id)
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
