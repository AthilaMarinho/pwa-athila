import { fail, ok, readJson } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { updateProfile } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function PATCH(request: Request) {
  try {
    const user = await requireUser(request)
    const body = await readJson<Record<string, unknown>>(request)
    return ok(
      await updateProfile(user, {
        name: body.name ? String(body.name) : undefined,
        phone: body.phone ? String(body.phone) : undefined,
        pixKey: body.pixKey !== undefined ? String(body.pixKey) : undefined,
      }),
    )
  } catch (error) {
    return fail(error)
  }
}
