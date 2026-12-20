import * as webpush from 'web-push'

import { db } from './db/client'
import { pushSubscriptions } from './db/schema'

/** Web Push: requer VAPID_PUBLIC_KEY/VAPID_PRIVATE_KEY no ambiente. */
export function pushConfigured(): boolean {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY)
}

export async function sendPushToAll(title: string, body: string, url = '/') {
  if (!pushConfigured()) return
  webpush.setVapidDetails(
    'mailto:athilamarinho612@gmail.com',
    process.env.VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  )
  const subscriptions = await db.select().from(pushSubscriptions)
  await Promise.allSettled(
    subscriptions.map((sub) =>
      webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({ title, body, url }),
      ),
    ),
  )
}
