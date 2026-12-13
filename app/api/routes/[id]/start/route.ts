import { fail, ok } from '@/lib/api-helpers'
import { startRoute } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await startRoute(id)
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
