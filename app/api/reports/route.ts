import { fail, ok } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { getReports } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const user = await requireUser(request, ['admin', 'company'])
    return ok(await getReports(user))
  } catch (error) {
    return fail(error)
  }
}
