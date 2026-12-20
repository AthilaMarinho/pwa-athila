import { fail, ok } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { getBootstrap } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const user = await requireUser(request)
    return ok(await getBootstrap(user))
  } catch (error) {
    return fail(error)
  }
}
