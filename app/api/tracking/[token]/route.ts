import { fail, ok } from '@/lib/api-helpers'
import { getPublicTracking } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params
    return ok(await getPublicTracking(token))
  } catch (error) {
    return fail(error)
  }
}
