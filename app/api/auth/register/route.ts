import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { register, type RegisterPayload } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['role', 'name', 'email', 'phone', 'password'])
    const result = await register(body as unknown as RegisterPayload)
    return ok(result, 201)
  } catch (error) {
    return fail(error)
  }
}
