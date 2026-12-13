import { fail, ok, readJson, requireFields, sessionCookie } from '@/lib/api-helpers'
import { login } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['email', 'password'])
    const { session, token, expiresAt } = await login(String(body.email), String(body.password))
    const response = ok({ session })
    response.cookies.set(sessionCookie(token, expiresAt))
    return response
  } catch (error) {
    return fail(error)
  }
}
