import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { importOrdersCsv } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    const user = await requireUser(request, ['admin', 'company'])
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['csv'])
    const result = await importOrdersCsv(
      String(body.csv),
      user.role === 'company' ? user.companyId : undefined,
    )
    return ok(result, 201)
  } catch (error) {
    return fail(error)
  }
}
