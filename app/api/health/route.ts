import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

/** Health público e mínimo: não expõe dados nem contagens. */
export async function GET() {
  return NextResponse.json({ ok: true })
}
