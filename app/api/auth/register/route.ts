import { fail, ok, readJson, requireFields, sessionCookie } from '@/lib/api-helpers'
import { register, type RegisterPayload } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['role', 'name', 'email', 'phone', 'password'])
    const { session, token, expiresAt, code } = await register(body as unknown as RegisterPayload)
    const response = ok({ session, code }, 201)
    response.cookies.set(sessionCookie(token, expiresAt))
    return response
  } catch (error) {
    return fail(error)
  }
}
