import { fail, ok, readJson, requireFields } from '@/lib/api-helpers'
import { requireUser } from '@/lib/db/auth'
import { DbError, removeDriver, setDriverStatus } from '@/lib/db/services'
import type { DriverStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'

function driverId(raw: string): number {
  const id = Number(raw)
  if (!Number.isInteger(id)) throw new DbError('ID de entregador inválido.')
  return id
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser(request, ['admin', 'delivery'])
    const { id } = await params
    const target = driverId(id)
    if (user.role === 'delivery' && user.driverId !== target) {
      throw new DbError('Seu perfil não tem permissão para este entregador.', 403)
    }
    const body = await readJson<Record<string, unknown>>(request)
    requireFields(body, ['status'])
    await setDriverStatus(target, body.status as DriverStatus)
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireUser(request, ['admin'])
    const { id } = await params
    await removeDriver(driverId(id))
    return ok({ ok: true })
  } catch (error) {
    return fail(error)
  }
}
