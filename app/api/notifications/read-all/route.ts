import { fail, ok } from '@/lib/api-helpers'
import { markAllNotificationsRead } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST() {
  try {
    await markAllNotificationsRead()
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
