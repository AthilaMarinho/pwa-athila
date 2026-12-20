import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { createDriver } from '@/lib/db/services'
import type { Driver } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    await requireUser(request, ['admin'])
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['name', 'email'])
    const driver = await createDriver(body as unknown as Omit<Driver, 'id' | 'initials' | 'rating' | 'location'>)
    return ok({ driver }, 201)
  } catch (error) {
    return fail(error)
  }
}
