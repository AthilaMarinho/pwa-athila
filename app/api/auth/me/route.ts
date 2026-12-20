import { fail, ok } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const user = await requireUser(request)
    return ok({
      session: {
        email: user.email,
        name: user.name,
        role: user.role,
        companyId: user.companyId,
        driverId: user.driverId,
      },
    })
  } catch (error) {
    return fail(error)
  }
}
