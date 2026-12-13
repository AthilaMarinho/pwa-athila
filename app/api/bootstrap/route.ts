import { fail, ok } from '@/lib/api-helpers'
import { getBootstrap } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    return ok(await getBootstrap())
  } catch (error) {
    return fail(error)
  }
}
