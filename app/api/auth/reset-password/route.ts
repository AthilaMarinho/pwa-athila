import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { resetPassword } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['email', 'code', 'password'])
    return ok(await resetPassword(String(body.email), String(body.code), String(body.password)))
  } catch (error) {
    return fail(error)
  }
}
