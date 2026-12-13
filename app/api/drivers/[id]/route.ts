import { DbError } from '@/lib/db/services'
import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { removeDriver, setDriverStatus } from '@/lib/db/services'
import type { DriverStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'

function driverId(raw: string): number {
  const id = Number(raw)
  if (!Number.isInteger(id)) throw new DbError('ID de entregador inválido.')
  return id
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['status'])
    await setDriverStatus(driverId(id), body.status as DriverStatus)
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    await removeDriver(driverId(id))
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
