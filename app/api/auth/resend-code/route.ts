import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { resendVerificationCode } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['email'])
    return ok(await resendVerificationCode(String(body.email)))
  } catch (error) {
    return fail(error)
  }
}
