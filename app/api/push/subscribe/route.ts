import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { savePushSubscription } from '@/lib/db/services'

export const dynamic = 'force-dynamic'

export async function GET() {
  return ok({ publicKey: process.env.VAPID_PUBLIC_KEY ?? null })
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(request)
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['endpoint', 'keys'])
    return ok(
      await savePushSubscription(
        user,
        body as unknown as { endpoint: string; keys: { p256dh: string; auth: string } },
      ),
      201,
    )
  } catch (error) {
    return fail(error)
  }
}
