import { fail, ok, readJson, requireFields, sessionCookie } from '@/lib/api-helpers'
import { verifyEmail } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['email', 'code'])
    const { session, token, expiresAt } = await verifyEmail(String(body.email), String(body.code))
    const response = ok({ session })
    response.cookies.set(sessionCookie(token, expiresAt))
    return response
  } catch (error) {
    return fail(error)
  }
}
