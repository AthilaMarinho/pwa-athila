import { ok } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

/** Health público e mínimo: não expõe dados nem contagens. */
export async function GET() {
  return ok({ ok: true })
}
