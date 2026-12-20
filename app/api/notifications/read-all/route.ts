import { fail, ok } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { markAllNotificationsRead } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const user = await requireUser(request)
    await markAllNotificationsRead(user)
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
