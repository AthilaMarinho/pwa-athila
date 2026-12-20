import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { changePassword } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const user = await requireUser(request)
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['current', 'next'])
    return ok(await changePassword(user, String(body.current), String(body.next)))
  } catch (error) {
    return fail(error)
  }
}
