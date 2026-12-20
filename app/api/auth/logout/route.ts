import { fail, ok, SESSION_COOKIE } from '@/lib/api-helpers'
import { destroySession } from '@/lib/db/auth'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    await destroySession(request)
    const response = ok({ ok: true })
    response.cookies.set({
      name: SESSION_COOKIE,
      value: '',
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      expires: new Date(0),
    })
    return response
  } catch (error) {
    return fail(error)
  }
}
