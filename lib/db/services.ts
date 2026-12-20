import { createHash, randomBytes, randomUUID } from 'node:crypto'

import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'

import { sendAuthCodeEmail } from '../email'
import { geocodeAddress } from '../geocode'
import { sendPushToAll } from '../push'
import { ORIGIN_LATLNG, estimateEtaMin, initialsOf, latLngFor, optimizeOrder, pathDistanceKm } from '../geo'
import { optimizeTrip } from '../routing'
import type {
  AppNotification,
  Company,
  DeliveryRoute,
  Driver,
  DriverStatus,
  Incident,
  IncidentType,
  Order,
  OrderStatus,
  Role,
  Session,
  Tone,
  Vehicle,
} from '../types'
import type { AuthUser } from './auth'
import { db } from './client'
import { ensureDatabase } from './ensure'
import { hashPassword, verifyPassword } from './password'
import {
  authCodes,
  companies,
  counters,
  customers,
  driverLocations,
  drivers,
  incidents,
  notifications,
  orders,
  pushSubscriptions,
  orderStatusHistory,
  routes,
  routeStops,
  sessions,
  users,
  type CompanyRow,
  type DriverRow,
  type IncidentRow,
  type NotificationRow,
  type OrderRow,
  type RouteRow,
} from './schema'

export { DbError } from './errors'
import { DbError } from './errors'

const now = () => new Date().toISOString()
const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`

/* ------------------------------------------------------------------ */
/* Mapeamento linha do banco -> formato que a UI já consome            */
/* ------------------------------------------------------------------ */

const toCompany = (c: CompanyRow): Company => ({
  id: c.id,
  name: c.name,
  cnpj: c.cnpj,
  segment: c.segment,
  address: c.address,
  verificationCode: c.verificationCode,
  pixKey: c.pixKey ?? undefined,
})

const toDriver = (d: DriverRow): Driver => ({
  id: d.id,
  name: d.name,
  initials: d.initials || initialsOf(d.name),
  email: d.email,
  phone: d.phone,
  vehicle: d.vehicle,
  plate: d.plate,
  capacity: d.capacityKg,
  status: d.status,
  employmentType: d.employmentType,
  cnhVerified: d.cnhVerified,
  location: d.locationLabel,
  rating: d.rating,
})

const toOrder = (o: OrderRow, companyName: string): Order => ({
  id: o.id,
  customer: o.customerName,
  customerPhone: o.customerPhone,
  address: o.address,
  neighborhood: o.neighborhood,
  status: o.status,
  priority: o.priority,
  productType: o.productType,
  weight: o.weightKg,
  value: o.valueCents / 100,
  window: o.deliveryWindow,
  companyId: o.companyId,
  companyName,
  driverId: o.driverId ?? undefined,
  routeId: o.routeId ?? undefined,
  notes: o.notes ?? undefined,
  createdAt: o.createdAt,
  deliveredAt: o.deliveredAt ?? undefined,
  paymentStatus: o.paymentStatus,
  paymentMethod: o.paymentMethod ?? undefined,
  proofCode: o.proofCode ?? undefined,
  lat: o.lat ?? undefined,
  lng: o.lng ?? undefined,
  trackingToken: o.trackingToken ?? undefined,
})

const toRoute = (r: RouteRow, orderIds: string[]): DeliveryRoute => ({
  id: r.id,
  name: r.name,
  driverId: r.driverId,
  orderIds,
  status: r.status === 'Cancelada' ? 'Planejada' : r.status,
  optimized: r.optimized,
  distanceKm: r.distanceKm,
  etaMin: r.etaMin,
  progress: r.progress,
  createdAt: r.createdAt,
})

const toIncident = (i: IncidentRow): Incident => ({
  id: i.id,
  orderId: i.orderId,
  driverId: i.driverId ?? 0,
  type: i.type,
  status: i.status,
  note: i.note,
  time: new Date(i.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
  createdAt: i.createdAt,
})

const toNotification = (n: NotificationRow): AppNotification => ({
  id: n.id,
  title: n.title,
  meta: n.meta,
  tone: n.tone,
  unread: !n.readAt,
  createdAt: n.createdAt,
  role: n.role ?? undefined,
})

/* ------------------------------------------------------------------ */
/* Leitura geral (bootstrap da UI)                                     */
/* ------------------------------------------------------------------ */

export async function getBootstrap(user?: AuthUser) {
  const locationRows = await db
    .select()
    .from(driverLocations)
    .orderBy(desc(driverLocations.recordedAt))
    .limit(500)
  const latestLocation = new Map<number, (typeof locationRows)[number]>()
  for (const loc of locationRows) {
    if (!latestLocation.has(loc.driverId)) latestLocation.set(loc.driverId, loc)
  }
  const [companyRows, driverRows, orderRows, routeRows, stopRows, incidentRows, notificationRows] =
    await Promise.all([
      db.select().from(companies),
      db.select().from(drivers).orderBy(asc(drivers.id)),
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db
        .select()
        .from(routes)
        .where(sql`${routes.status} != 'Cancelada'`)
        .orderBy(desc(routes.createdAt)),
      db.select().from(routeStops).orderBy(asc(routeStops.sequence)),
      db.select().from(incidents).orderBy(desc(incidents.createdAt)),
      db.select().from(notifications).orderBy(desc(notifications.createdAt)).limit(30),
    ])

  // Escopo por papel: admin vê tudo; empresa vê só os próprios dados;
  // entregador vê só o que está atribuído a ele.
  let scopedCompanies = companyRows
  let scopedDrivers = driverRows
  let scopedOrders = orderRows
  let scopedRoutes = routeRows
  let scopedIncidents = incidentRows
  let scopedNotifications = notificationRows
  if (user?.role === 'company') {
    scopedOrders = orderRows.filter((o) => o.companyId === user.companyId)
    const orderIds = new Set(scopedOrders.map((o) => o.id))
    const routeIds = new Set(scopedOrders.map((o) => o.routeId).filter(Boolean))
    scopedCompanies = companyRows.filter((c) => c.id === user.companyId)
    scopedDrivers = driverRows.filter(
      (d) => d.companyId === user.companyId || scopedOrders.some((o) => o.driverId === d.id),
    )
    scopedRoutes = routeRows.filter((r) => routeIds.has(r.id))
    scopedIncidents = incidentRows.filter((i) => orderIds.has(i.orderId))
    scopedNotifications = notificationRows.filter((n) => !n.role || n.role === 'company')
  } else if (user?.role === 'delivery') {
    scopedOrders = orderRows.filter((o) => o.driverId === user.driverId)
    const orderIds = new Set(scopedOrders.map((o) => o.id))
    scopedRoutes = routeRows.filter((r) => r.driverId === user.driverId)
    scopedDrivers = driverRows.filter((d) => d.id === user.driverId)
    const companyIds = new Set(scopedOrders.map((o) => o.companyId))
    scopedCompanies = companyRows.filter((c) => companyIds.has(c.id) || c.id === user.companyId)
    scopedIncidents = incidentRows.filter(
      (i) => i.driverId === user.driverId || orderIds.has(i.orderId),
    )
    scopedNotifications = notificationRows.filter((n) => !n.role || n.role === 'delivery')
  }

  const companyName = new Map(companyRows.map((c) => [c.id, c.name]))
  const stopsByRoute = new Map<string, string[]>()
  for (const s of stopRows) {
    const list = stopsByRoute.get(s.routeId) ?? []
    list.push(s.orderId)
    stopsByRoute.set(s.routeId, list)
  }
  const maxOrderSeq = orderRows.reduce((max, o) => {
    const n = Number(o.id.replace('PED-', ''))
    return Number.isFinite(n) ? Math.max(max, n) : max
  }, 1000)

  return {
    companies: scopedCompanies.map(toCompany),
    drivers: scopedDrivers.map((d) => {
      const loc = latestLocation.get(d.id)
      return { ...toDriver(d), lat: loc?.lat, lng: loc?.lng, lastLocationAt: loc?.recordedAt }
    }),
    orders: scopedOrders.map((o) => toOrder(o, companyName.get(o.companyId) ?? '')),
    routes: scopedRoutes.map((r) => toRoute(r, stopsByRoute.get(r.id) ?? [])),
    incidents: scopedIncidents.map(toIncident),
    notifications: scopedNotifications.map(toNotification),
    orderSeq: maxOrderSeq + 1,
  }
}

export async function pushNotification(title: string, meta: string, tone: Tone, role?: Role) {
  await db.insert(notifications).values({ id: uid('N'), title, meta, tone, role: role ?? null })
  void sendPushToAll(title, meta).catch(() => {})
}

export async function markAllNotificationsRead(user?: AuthUser) {
  const unread = sql`${notifications.readAt} is null`
  const scope =
    user && user.role !== 'admin'
      ? and(unread, sql`(${notifications.role} is null or ${notifications.role} = ${user.role})`)
      : unread
  await db.update(notifications).set({ readAt: now() }).where(scope)
}

/* ------------------------------------------------------------------ */
/* Autenticação                                                        */
/* ------------------------------------------------------------------ */

const SESSION_DAYS = 30

async function createSession(userId: string) {
  const token = randomBytes(32).toString('hex')
  const tokenHash = createHash('sha256').update(token).digest('hex')
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toISOString()
  await db.insert(sessions).values({ id: randomUUID(), userId, tokenHash, expiresAt })
  return { token, expiresAt }
}

export async function login(email: string, password: string) {
  await ensureDatabase()
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()))
    .limit(1)
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new DbError('E-mail ou senha inválidos.', 401)
  }
  if (!user.emailVerifiedAt) {
    throw new DbError('Confirme seu e-mail para entrar. Enviamos um código para você.', 403)
  }
  const session: Session = {
    email: user.email,
    name: user.name,
    role: user.role,
    companyId: user.companyId ?? undefined,
    driverId: user.driverId ?? undefined,
  }
  const { token, expiresAt } = await createSession(user.id)
  return { session, token, expiresAt }
}

export interface RegisterPayload {
  role: Role
  name: string
  email: string
  phone: string
  password: string
  companyName?: string
  cnpj?: string
  segment?: string
  companyAddress?: string
  employmentType?: 'autonomous' | 'company'
  vehicle?: Vehicle
  plate?: string
  capacity?: number
  cnhNumber?: string
  companyCode?: string
  store?: string
  invite?: string
}

const genCompanyCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let c = ''
  for (let i = 0; i < 4; i++) c += chars[Math.floor(Math.random() * chars.length)]
  return `EMP-${c}`
}

export async function register(p: RegisterPayload) {
  await ensureDatabase()
  const email = p.email.trim().toLowerCase()
  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1)
  if (existing) throw new DbError('Já existe uma conta com este e-mail.', 409)

  let companyId: string | undefined
  let driverId: number | undefined
  let name = p.name
  let code: string | undefined

  const result = await db.transaction(async (tx) => {
    if (p.role === 'company') {
      code = genCompanyCode()
      companyId = uid('CMP')
      name = p.companyName || p.name
      await tx.insert(companies).values({
        id: companyId,
        name,
        cnpj: p.cnpj || '',
        segment: p.segment || 'Supermercado',
        address: p.companyAddress || '',
        verificationCode: code,
      })
    }

    if (p.role === 'delivery') {
      let linkedCompanyId: string | null = null
      if (p.employmentType === 'company') {
        const [company] = await tx
          .select()
          .from(companies)
          .where(eq(companies.verificationCode, (p.companyCode || '').toUpperCase()))
          .limit(1)
        if (!company) throw new DbError('Código de verificação da empresa inválido.')
        linkedCompanyId = company.id
      }
      const vehicle = p.vehicle || 'Motocicleta'
      const [driver] = await tx
        .insert(drivers)
        .values({
          name: p.name,
          initials: initialsOf(p.name),
          email,
          phone: p.phone,
          vehicle,
          plate: (p.plate || '').toUpperCase(),
          capacityKg: p.capacity || (vehicle === 'Motocicleta' ? 25 : vehicle === 'Carro' ? 100 : 300),
          status: 'Disponível',
          employmentType: p.employmentType || 'autonomous',
          companyId: linkedCompanyId,
          cnhVerified: p.employmentType === 'company' || (p.cnhNumber || '').length === 11,
          cnhNumber: p.cnhNumber || null,
          locationLabel: 'Mercado Central',
          rating: 5,
        })
        .returning()
      driverId = driver.id
      companyId = linkedCompanyId ?? undefined
    }

    if (p.role === 'admin' && (p.invite || '').toUpperCase() !== 'SMART-ADM') {
      throw new DbError('Código convite inválido (demo: SMART-ADM).')
    }

    const userId = randomUUID()
    await tx.insert(users).values({
      id: userId,
      email,
      passwordHash: hashPassword(p.password),
      name,
      phone: p.phone,
      role: p.role,
      companyId: companyId ?? null,
      driverId: driverId ?? null,
      store: p.role === 'admin' ? p.store || 'Mercado Central' : null,
    })
    return userId
  })

  void result
  const delivery = await issueAuthCode(email, 'verify-email')
  return { needsVerification: true as const, email, code, ...delivery }
}

/* ------------------------------------------------------------------ */
/* Códigos de autenticação por e-mail                                  */
/* ------------------------------------------------------------------ */

const CODE_TTL_MIN = 10
const CODE_MAX_ATTEMPTS = 5
const CODE_MAX_PER_HOUR = 5

const hashCode = (email: string, purpose: string, code: string) =>
  createHash('sha256').update(`${email}:${purpose}:${code}`).digest('hex')

export async function issueAuthCode(email: string, purpose: 'verify-email' | 'reset-password') {
  await ensureDatabase()
  const normalized = email.trim().toLowerCase()
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const recent = await db
    .select({ id: authCodes.id })
    .from(authCodes)
    .where(
      and(
        eq(authCodes.email, normalized),
        eq(authCodes.purpose, purpose),
        sql`${authCodes.createdAt} > ${hourAgo}`,
      ),
    )
  if (recent.length >= CODE_MAX_PER_HOUR) {
    throw new DbError('Muitos códigos pedidos. Aguarde alguns minutos e tente de novo.', 429)
  }
  const code = String(Math.floor(100000 + Math.random() * 900000))
  await db.insert(authCodes).values({
    id: randomUUID(),
    email: normalized,
    purpose,
    codeHash: hashCode(normalized, purpose, code),
    expiresAt: new Date(Date.now() + CODE_TTL_MIN * 60 * 1000).toISOString(),
  })
  const delivery = await sendAuthCodeEmail(normalized, code, purpose)
  return { delivered: delivery.delivered, demoCode: delivery.demoCode }
}

async function consumeAuthCode(
  email: string,
  purpose: 'verify-email' | 'reset-password',
  code: string,
) {
  const normalized = email.trim().toLowerCase()
  const [row] = await db
    .select()
    .from(authCodes)
    .where(and(eq(authCodes.email, normalized), eq(authCodes.purpose, purpose)))
    .orderBy(desc(authCodes.createdAt))
    .limit(1)
  if (!row || row.consumedAt || new Date(row.expiresAt).getTime() < Date.now()) {
    throw new DbError('Código expirado. Peça um novo código.', 400)
  }
  if (row.attempts >= CODE_MAX_ATTEMPTS) {
    throw new DbError('Muitas tentativas. Peça um novo código.', 429)
  }
  if (row.codeHash !== hashCode(normalized, purpose, code.trim())) {
    await db
      .update(authCodes)
      .set({ attempts: row.attempts + 1 })
      .where(eq(authCodes.id, row.id))
    throw new DbError('Código inválido. Confira e tente de novo.', 400)
  }
  await db.update(authCodes).set({ consumedAt: now() }).where(eq(authCodes.id, row.id))
  return normalized
}

export async function verifyEmail(email: string, code: string) {
  await ensureDatabase()
  const normalized = await consumeAuthCode(email, 'verify-email', code)
  const [user] = await db.select().from(users).where(eq(users.email, normalized)).limit(1)
  if (!user) throw new DbError('Conta não encontrada.', 404)
  await db
    .update(users)
    .set({ emailVerifiedAt: now(), updatedAt: now() })
    .where(eq(users.id, user.id))
  const session: Session = {
    email: user.email,
    name: user.name,
    role: user.role,
    companyId: user.companyId ?? undefined,
    driverId: user.driverId ?? undefined,
  }
  const { token, expiresAt } = await createSession(user.id)
  return { session, token, expiresAt }
}

export async function resendVerificationCode(email: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()))
    .limit(1)
  if (!user) throw new DbError('Conta não encontrada.', 404)
  if (user.emailVerifiedAt) throw new DbError('Este e-mail já foi confirmado.', 400)
  return issueAuthCode(user.email, 'verify-email')
}

export async function requestPasswordReset(email: string) {
  await ensureDatabase()
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()))
    .limit(1)
  // Não revela se o e-mail existe.
  if (!user) return { delivered: true }
  return issueAuthCode(user.email, 'reset-password')
}

export async function resetPassword(email: string, code: string, newPassword: string) {
  await ensureDatabase()
  if (newPassword.length < 8) {
    throw new DbError('A nova senha deve ter pelo menos 8 caracteres.')
  }
  const normalized = await consumeAuthCode(email, 'reset-password', code)
  const [user] = await db.select().from(users).where(eq(users.email, normalized)).limit(1)
  if (!user) throw new DbError('Conta não encontrada.', 404)
  await db
    .update(users)
    .set({
      passwordHash: hashPassword(newPassword),
      emailVerifiedAt: user.emailVerifiedAt ?? now(),
      updatedAt: now(),
    })
    .where(eq(users.id, user.id))
  await db.delete(sessions).where(eq(sessions.userId, user.id))
  return { ok: true }
}

/* ------------------------------------------------------------------ */
/* Pedidos                                                             */
/* ------------------------------------------------------------------ */

export interface NewOrderInput {
  customer: string
  customerPhone: string
  address: string
  neighborhood: string
  priority: Order['priority']
  productType: Order['productType']
  weight: number
  value: number
  window: string
  notes?: string
  companyId?: string
}

async function nextOrderCode(tx: typeof db): Promise<string> {
  const [row] = await tx.select().from(counters).where(eq(counters.name, 'order')).limit(1)
  const next = (row?.value ?? 1000) + 1
  await tx
    .insert(counters)
    .values({ name: 'order', value: next })
    .onConflictDoUpdate({ target: counters.name, set: { value: next } })
  return `PED-${next}`
}

export async function createOrder(input: NewOrderInput): Promise<Order> {
  const coords = await geocodeAddress(input.address, input.neighborhood)
  const order = await db.transaction(async (tx) => {
    const [company] = input.companyId
      ? await tx.select().from(companies).where(eq(companies.id, input.companyId)).limit(1)
      : await tx.select().from(companies).limit(1)
    if (!company) throw new DbError('Nenhuma empresa cadastrada para receber o pedido.')

    // Reaproveita o cliente pelo telefone dentro da empresa, ou cadastra.
    let customerId: string | null = null
    if (input.customerPhone) {
      const [found] = await tx
        .select()
        .from(customers)
        .where(and(eq(customers.companyId, company.id), eq(customers.phone, input.customerPhone)))
        .limit(1)
      customerId = found?.id ?? null
    }
    if (!customerId) {
      customerId = randomUUID()
      await tx.insert(customers).values({
        id: customerId,
        companyId: company.id,
        name: input.customer,
        phone: input.customerPhone,
        address: input.address,
        neighborhood: input.neighborhood,
      })
    }

    const id = await nextOrderCode(tx as unknown as typeof db)
    const [row] = await tx
      .insert(orders)
      .values({
        id,
        companyId: company.id,
        customerId,
        customerName: input.customer,
        customerPhone: input.customerPhone,
        address: input.address,
        neighborhood: input.neighborhood,
        status: 'Pendente',
        priority: input.priority,
        productType: input.productType,
        weightKg: input.weight,
        valueCents: Math.round(input.value * 100),
        deliveryWindow: input.window,
        notes: input.notes ?? null,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        trackingToken: randomBytes(16).toString('hex'),
      })
      .returning()
    await tx.insert(orderStatusHistory).values({ orderId: id, fromStatus: null, toStatus: 'Pendente' })
    return toOrder(row, company.name)
  })

  await pushNotification(
    `Novo pedido ${order.id}`,
    `${order.customer} • ${order.neighborhood} • ${order.productType}`,
    'neutral',
    'admin',
  )
  return order
}

export async function setOrderStatus(id: string, status: OrderStatus) {
  const [current] = await db.select().from(orders).where(eq(orders.id, id)).limit(1)
  if (!current) throw new DbError('Pedido não encontrado.', 404)
  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({
        status,
        deliveredAt: status === 'Entregue' ? now() : current.deliveredAt,
        cancelledAt: status === 'Cancelado' ? now() : current.cancelledAt,
      })
      .where(eq(orders.id, id))
    await tx
      .insert(orderStatusHistory)
      .values({ orderId: id, fromStatus: current.status, toStatus: status })
    if (status === 'Entregue') {
      await tx
        .update(routeStops)
        .set({ status: 'Entregue', completedAt: now() })
        .where(eq(routeStops.orderId, id))
    }
  })
}

/* ------------------------------------------------------------------ */
/* Entregadores                                                        */
/* ------------------------------------------------------------------ */

export async function createDriver(input: Omit<Driver, 'id' | 'initials' | 'rating' | 'location'>) {
  const [row] = await db
    .insert(drivers)
    .values({
      name: input.name,
      initials: initialsOf(input.name),
      email: input.email.toLowerCase(),
      phone: input.phone,
      vehicle: input.vehicle,
      plate: input.plate.toUpperCase(),
      capacityKg: input.capacity,
      status: input.status,
      employmentType: input.employmentType,
      cnhVerified: input.cnhVerified,
      locationLabel: 'Mercado Central',
      rating: 5,
    })
    .returning()
  return toDriver(row)
}

export async function setDriverStatus(id: number, status: DriverStatus) {
  await db.update(drivers).set({ status }).where(eq(drivers.id, id))
}

export async function removeDriver(id: number) {
  // Pedidos/rotas históricas mantêm referência via ON DELETE SET NULL/RESTRICT:
  // se houver rota do entregador, o banco bloqueia e devolvemos erro claro.
  try {
    await db.delete(drivers).where(eq(drivers.id, id))
  } catch {
    throw new DbError('Entregador possui rotas registradas e não pode ser removido.', 409)
  }
}

/* ------------------------------------------------------------------ */
/* Rotas                                                               */
/* ------------------------------------------------------------------ */

export async function createRoute(driverId: number, orderIds: string[], optimized: boolean) {
  const [driver] = await db.select().from(drivers).where(eq(drivers.id, driverId)).limit(1)
  if (!driver) throw new DbError('Selecione um entregador.')
  if (orderIds.length === 0) throw new DbError('Selecione ao menos um pedido.')

  const selected = await db.select().from(orders).where(inArray(orders.id, orderIds))
  if (selected.length !== orderIds.length) throw new DbError('Algum pedido selecionado não existe.')
  const weight = selected.reduce((sum, o) => sum + o.weightKg, 0)
  if (weight > driver.capacityKg) throw new DbError('Capacidade do veículo excedida.')

  let ordered = optimized
    ? optimizeOrder(selected)
    : orderIds.map((id) => selected.find((o) => o.id === id)!)
  let tripDistanceKm: number | undefined
  let tripEtaMin: number | undefined
  if (optimized) {
    // Reordena pelas ruas (tempo real de direção) quando o OSRM responde
    const trip = await optimizeTrip(
      ORIGIN_LATLNG,
      ordered.map((o) => {
        const point = o.lat != null && o.lng != null ? { lat: o.lat, lng: o.lng } : latLngFor(o.neighborhood)
        return { item: o, ...point }
      }),
    )
    if (trip) {
      ordered = trip.ordered
      tripDistanceKm = trip.distanceKm
      tripEtaMin = trip.etaMin
    }
  }
  const orderedIds = ordered.map((o) => o.id)
  const hoods = [...new Set(ordered.map((o) => o.neighborhood))].slice(0, 2)
  const stops = ordered.map((o) => o.neighborhood)
  const distanceKm = tripDistanceKm ?? pathDistanceKm(stops)

  const route = await db.transaction(async (tx) => {
    const existing = await tx.select({ id: routes.id }).from(routes)
    const id = `ROTA-${String(existing.length + 1).padStart(2, '0')}${existing.length >= 1 ? Math.random().toString(36).slice(2, 4).toUpperCase() : ''}`
    const [row] = await tx
      .insert(routes)
      .values({
        id,
        name: `Rota ${hoods.join(' / ')}`,
        driverId,
        status: 'Planejada',
        optimized,
        distanceKm,
        etaMin: tripEtaMin ?? estimateEtaMin(distanceKm, stops.length),
        progress: 0,
      })
      .returning()
    for (const [index, orderId] of orderedIds.entries()) {
      await tx.insert(routeStops).values({ routeId: id, orderId, sequence: index + 1 })
      await tx.update(orders).set({ routeId: id, driverId }).where(eq(orders.id, orderId))
    }
    return toRoute(row, orderedIds)
  })

  await pushNotification(
    `${route.id} planejada para ${driver.name}`,
    `${orderIds.length} paradas • ${weight} kg`,
    'success',
  )
  return route
}

export async function startRoute(routeId: string) {
  const [route] = await db.select().from(routes).where(eq(routes.id, routeId)).limit(1)
  if (!route) throw new DbError('Rota não encontrada.', 404)
  const stops = await db.select().from(routeStops).where(eq(routeStops.routeId, routeId))
  await db.transaction(async (tx) => {
    await tx
      .update(routes)
      .set({ status: 'Em rota', progress: 0.05, startedAt: now() })
      .where(eq(routes.id, routeId))
    for (const stop of stops) {
      const [order] = await tx.select().from(orders).where(eq(orders.id, stop.orderId)).limit(1)
      if (order && order.status !== 'Entregue') {
        await tx.update(orders).set({ status: 'Em rota' }).where(eq(orders.id, stop.orderId))
        await tx
          .insert(orderStatusHistory)
          .values({ orderId: stop.orderId, fromStatus: order.status, toStatus: 'Em rota' })
      }
    }
    await tx.update(drivers).set({ status: 'Em rota' }).where(eq(drivers.id, route.driverId))
  })
  const [driver] = await db.select().from(drivers).where(eq(drivers.id, route.driverId)).limit(1)
  await pushNotification(
    `${routeId} iniciada por ${driver?.name ?? 'entregador'}`,
    `${stops.length} paradas programadas`,
    'neutral',
  )
}

export async function cancelRoute(routeId: string) {
  const [route] = await db.select().from(routes).where(eq(routes.id, routeId)).limit(1)
  if (!route || route.status !== 'Planejada') return
  await db.transaction(async (tx) => {
    await tx.update(routes).set({ status: 'Cancelada' }).where(eq(routes.id, routeId))
    await tx.delete(routeStops).where(eq(routeStops.routeId, routeId))
    await tx
      .update(orders)
      .set({ routeId: null, driverId: null })
      .where(eq(orders.routeId, routeId))
  })
}

export interface CompleteStopOptions {
  proofCode?: string
  paymentStatus?: 'Pendente' | 'Pago' | 'Na entrega'
  paymentMethod?: string
}

export async function completeStop(orderId: string, options: CompleteStopOptions = {}) {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1)
  if (!order) throw new DbError('Pedido não encontrado.', 404)

  await db.transaction(async (tx) => {
    await tx
      .update(orders)
      .set({
        status: 'Entregue',
        deliveredAt: now(),
        proofCode: options.proofCode ?? order.proofCode,
        paymentStatus: options.paymentStatus ?? order.paymentStatus,
        paymentMethod: options.paymentMethod ?? order.paymentMethod,
      })
      .where(eq(orders.id, orderId))
    await tx
      .insert(orderStatusHistory)
      .values({ orderId, fromStatus: order.status, toStatus: 'Entregue' })
    await tx
      .update(routeStops)
      .set({ status: 'Entregue', completedAt: now() })
      .where(eq(routeStops.orderId, orderId))

    if (order.routeId) {
      const stops = await tx.select().from(routeStops).where(eq(routeStops.routeId, order.routeId))
      const done = stops.filter((s) => s.status === 'Entregue' || s.orderId === orderId).length
      const finished = done === stops.length
      await tx
        .update(routes)
        .set({
          status: finished ? 'Concluída' : 'Em rota',
          progress: stops.length ? done / stops.length : 1,
          completedAt: finished ? now() : null,
        })
        .where(eq(routes.id, order.routeId))
      if (order.driverId) {
        await tx
          .update(drivers)
          .set(
            finished
              ? { status: 'Disponível', locationLabel: 'Mercado Central' }
              : { locationLabel: order.neighborhood },
          )
          .where(eq(drivers.id, order.driverId))
      }
    }
  })

  await pushNotification(`${orderId} entregue`, `${order.customerName} • ${order.neighborhood}`, 'success')
}

/* ------------------------------------------------------------------ */
/* Ocorrências                                                         */
/* ------------------------------------------------------------------ */

export async function reportIncident(orderId: string, driverId: number, type: IncidentType, note: string) {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1)
  if (!order) throw new DbError('Pedido não encontrado.', 404)
  await db.transaction(async (tx) => {
    await tx
      .delete(incidents)
      .where(and(eq(incidents.orderId, orderId), eq(incidents.status, 'Aberta')))
    await tx.insert(incidents).values({
      id: uid('INC'),
      orderId,
      driverId: driverId || order.driverId,
      type,
      status: 'Aberta',
      note,
    })
    await tx.update(orders).set({ status: 'Com ocorrência' }).where(eq(orders.id, orderId))
    await tx
      .insert(orderStatusHistory)
      .values({ orderId, fromStatus: order.status, toStatus: 'Com ocorrência', note: type })
  })
  await pushNotification(`Ocorrência em ${orderId}`, `${type}${note ? ` • ${note}` : ''}`, 'danger')
}

export async function resolveIncident(
  orderId: string,
  opts: { reassignTo?: number; etaMin?: number; note: string },
) {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1)
  if (!order) throw new DbError('Pedido não encontrado.', 404)
  const [open] = await db
    .select()
    .from(incidents)
    .where(and(eq(incidents.orderId, orderId), eq(incidents.status, 'Aberta')))
    .limit(1)
  const detail = opts.note || (opts.reassignTo ? 'Reatribuído' : 'Resolvida')

  await db.transaction(async (tx) => {
    if (open) {
      await tx
        .update(incidents)
        .set({ status: 'Resolvida', note: detail, resolvedAt: now() })
        .where(eq(incidents.id, open.id))
    } else {
      await tx.insert(incidents).values({
        id: uid('INC'),
        orderId,
        driverId: order.driverId,
        type: 'Atraso no trânsito',
        status: 'Resolvida',
        note: detail,
        resolvedAt: now(),
      })
    }

    let routeId = order.routeId
    if (opts.reassignTo && opts.reassignTo !== order.driverId) {
      const targetRoutes = await tx
        .select()
        .from(routes)
        .where(and(eq(routes.driverId, opts.reassignTo), sql`${routes.status} != 'Concluída'`, sql`${routes.status} != 'Cancelada'`))
      const target = targetRoutes[0]
      await tx.delete(routeStops).where(eq(routeStops.orderId, orderId))
      if (target) {
        const stops = await tx.select().from(routeStops).where(eq(routeStops.routeId, target.id))
        await tx
          .insert(routeStops)
          .values({ routeId: target.id, orderId, sequence: stops.length + 1 })
        routeId = target.id
      } else {
        routeId = uid('ROTA')
        const distanceKm = pathDistanceKm([order.neighborhood])
        await tx.insert(routes).values({
          id: routeId,
          name: `Rota ${order.neighborhood}`,
          driverId: opts.reassignTo,
          status: 'Em rota',
          optimized: false,
          distanceKm,
          etaMin: estimateEtaMin(distanceKm, 1),
          progress: 0.05,
          startedAt: now(),
        })
        await tx.insert(routeStops).values({ routeId, orderId, sequence: 1 })
      }
      await tx.update(drivers).set({ status: 'Em rota' }).where(eq(drivers.id, opts.reassignTo))
    }

    if (opts.etaMin && routeId) {
      await tx.update(routes).set({ etaMin: opts.etaMin }).where(eq(routes.id, routeId))
    }

    await tx
      .update(orders)
      .set({
        status: 'Em rota',
        routeId,
        driverId: opts.reassignTo ?? order.driverId,
      })
      .where(eq(orders.id, orderId))
    await tx
      .insert(orderStatusHistory)
      .values({ orderId, fromStatus: order.status, toStatus: 'Em rota', note: detail })
  })

  await pushNotification(`Ocorrência resolvida em ${orderId}`, detail, 'success')
}

/* ------------------------------------------------------------------ */
/* Autorização por registro (escopo empresa/entregador)                */
/* ------------------------------------------------------------------ */

export async function assertOrderAccess(user: AuthUser, orderId: string) {
  const [order] = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1)
  if (!order) throw new DbError('Pedido não encontrado.', 404)
  if (user.role === 'company' && order.companyId !== user.companyId) {
    throw new DbError('Seu perfil não tem permissão para este pedido.', 403)
  }
  if (user.role === 'delivery' && order.driverId !== user.driverId) {
    throw new DbError('Seu perfil não tem permissão para este pedido.', 403)
  }
  return order
}

export async function assertRouteAccess(user: AuthUser, routeId: string) {
  const [route] = await db.select().from(routes).where(eq(routes.id, routeId)).limit(1)
  if (!route) throw new DbError('Rota não encontrada.', 404)
  if (user.role === 'delivery' && route.driverId !== user.driverId) {
    throw new DbError('Seu perfil não tem permissão para esta rota.', 403)
  }
  if (user.role === 'company') {
    throw new DbError('Seu perfil não tem permissão para esta rota.', 403)
  }
  return route
}

/* ------------------------------------------------------------------ */
/* GPS do entregador                                                   */
/* ------------------------------------------------------------------ */

export async function recordDriverLocation(
  driverId: number,
  lat: number,
  lng: number,
  accuracy?: number,
) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    throw new DbError('Coordenadas inválidas.')
  }
  const [driver] = await db.select().from(drivers).where(eq(drivers.id, driverId)).limit(1)
  if (!driver) throw new DbError('Entregador não encontrado.', 404)
  await db.insert(driverLocations).values({
    driverId,
    lat,
    lng,
    accuracy: accuracy ?? null,
  })
  await db
    .update(drivers)
    .set({ locationLabel: `GPS ${lat.toFixed(4)}, ${lng.toFixed(4)}`, updatedAt: now() })
    .where(eq(drivers.id, driverId))
  return { lat, lng, recordedAt: now() }
}

/* ------------------------------------------------------------------ */
/* Importação/exportação de pedidos (CSV)                               */
/* ------------------------------------------------------------------ */

function parseCsvLine(line: string, separator: string): string[] {
  const cells: string[] = []
  let current = ''
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') { current += '"'; i++ }
      else if (ch === '"') quoted = false
      else current += ch
    } else if (ch === '"') quoted = true
    else if (ch === separator) { cells.push(current.trim()); current = '' }
    else current += ch
  }
  cells.push(current.trim())
  return cells
}

/**
 * Importa pedidos de CSV com cabeçalho:
 * cliente;telefone;endereco;bairro;peso;valor;janela;prioridade;tipo
 * Aceita ; ou , como separador. Linhas inválidas são relatadas, não abortam.
 */
export async function importOrdersCsv(csv: string, companyId?: string) {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) throw new DbError('CSV vazio ou sem linhas de pedidos.')
  const separator = lines[0].includes(';') ? ';' : ','
  const created: string[] = []
  const errors: string[] = []
  for (let i = 1; i < lines.length; i++) {
    const [customer, phone, address, neighborhood, weight, value, window, priority, productType] =
      parseCsvLine(lines[i], separator)
    if (!customer || !address || !neighborhood) {
      errors.push(`Linha ${i + 1}: cliente, endereço e bairro são obrigatórios.`)
      continue
    }
    try {
      const order = await createOrder({
        customer,
        customerPhone: phone ?? '',
        address,
        neighborhood,
        weight: Number(String(weight ?? '0').replace(',', '.')) || 0,
        value: Number(String(value ?? '0').replace(',', '.')) || 0,
        window: window || '08:00 - 12:00',
        priority: (['Alta', 'Normal', 'Baixa'].includes(priority) ? priority : 'Normal') as Order['priority'],
        productType: (['Refrigerado', 'Congelado', 'Comum'].includes(productType)
          ? productType
          : 'Comum') as Order['productType'],
        companyId,
      })
      created.push(order.id)
    } catch (error) {
      errors.push(`Linha ${i + 1}: ${error instanceof Error ? error.message : 'erro desconhecido'}`)
    }
  }
  return { created, errors }
}

export async function exportOrdersCsv(user: AuthUser): Promise<string> {
  const data = await getBootstrap(user)
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const header =
    'pedido;cliente;telefone;endereco;bairro;status;prioridade;tipo;peso_kg;valor;janela;empresa;pagamento;forma_pagamento;criado_em;entregue_em'
  const rows = data.orders.map((o) =>
    [
      o.id, o.customer, o.customerPhone, o.address, o.neighborhood, o.status, o.priority,
      o.productType, o.weight, o.value.toFixed(2).replace('.', ','), o.window, o.companyName,
      o.paymentStatus ?? 'Pendente', o.paymentMethod ?? '', o.createdAt, o.deliveredAt ?? '',
    ].map(esc).join(';'),
  )
  return [header, ...rows].join('\n')
}

/* ------------------------------------------------------------------ */
/* Rastreio público, perfil, push e relatórios                          */
/* ------------------------------------------------------------------ */

export async function getPublicTracking(token: string) {
  await ensureDatabase()
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.trackingToken, token))
    .limit(1)
  if (!order) throw new DbError('Pedido não encontrado.', 404)
  const [company] = await db
    .select()
    .from(companies)
    .where(eq(companies.id, order.companyId))
    .limit(1)
  const driver = order.driverId
    ? (await db.select().from(drivers).where(eq(drivers.id, order.driverId)).limit(1))[0]
    : undefined
  const location = order.driverId
    ? (
        await db
          .select()
          .from(driverLocations)
          .where(eq(driverLocations.driverId, order.driverId))
          .orderBy(desc(driverLocations.recordedAt))
          .limit(1)
      )[0]
    : undefined
  return {
    id: order.id,
    customer: order.customerName,
    neighborhood: order.neighborhood,
    status: order.status,
    window: order.deliveryWindow,
    companyName: company?.name ?? '',
    driverName: driver?.name,
    driverLat: order.status === 'Em rota' ? location?.lat : undefined,
    driverLng: order.status === 'Em rota' ? location?.lng : undefined,
    lat: order.lat ?? undefined,
    lng: order.lng ?? undefined,
    deliveredAt: order.deliveredAt ?? undefined,
    createdAt: order.createdAt,
  }
}

export async function updateProfile(
  user: AuthUser,
  data: { name?: string; phone?: string; pixKey?: string },
) {
  await db
    .update(users)
    .set({
      name: data.name?.trim() || undefined,
      phone: data.phone?.trim(),
      updatedAt: now(),
    })
    .where(eq(users.id, user.id))
  if (data.pixKey !== undefined && user.companyId) {
    await db
      .update(companies)
      .set({ pixKey: data.pixKey.trim() || null, updatedAt: now() })
      .where(eq(companies.id, user.companyId))
  }
  if (user.driverId && (data.name || data.phone)) {
    await db
      .update(drivers)
      .set({
        name: data.name?.trim() || undefined,
        phone: data.phone?.trim(),
        updatedAt: now(),
      })
      .where(eq(drivers.id, user.driverId))
  }
  return { ok: true }
}

export async function changePassword(user: AuthUser, current: string, next: string) {
  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1)
  if (!row || !verifyPassword(current, row.passwordHash)) {
    throw new DbError('Senha atual incorreta.', 401)
  }
  if (next.length < 8) throw new DbError('A nova senha deve ter pelo menos 8 caracteres.')
  await db
    .update(users)
    .set({ passwordHash: hashPassword(next), updatedAt: now() })
    .where(eq(users.id, user.id))
  return { ok: true }
}

export async function savePushSubscription(
  user: AuthUser,
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
) {
  await db
    .insert(pushSubscriptions)
    .values({
      id: randomUUID(),
      userId: user.id,
      endpoint: subscription.endpoint,
      p256dh: subscription.keys.p256dh,
      auth: subscription.keys.auth,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { userId: user.id, p256dh: subscription.keys.p256dh, auth: subscription.keys.auth },
    })
  return { ok: true }
}

export async function getReports(user: AuthUser) {
  const data = await getBootstrap(user)
  const delivered = data.orders.filter((o) => o.status === 'Entregue')
  const byDay = new Map<string, number>()
  for (const order of delivered) {
    const day = (order.deliveredAt ?? order.createdAt).slice(0, 10)
    byDay.set(day, (byDay.get(day) ?? 0) + 1)
  }
  const byDriver = data.drivers
    .map((driver) => ({
      name: driver.name,
      delivered: delivered.filter((o) => o.driverId === driver.id).length,
      incidents: data.incidents.filter((i) => i.driverId === driver.id).length,
    }))
    .sort((a, b) => b.delivered - a.delivered)
  const revenue = delivered.reduce((sum, o) => sum + o.value, 0)
  const paid = data.orders
    .filter((o) => o.paymentStatus === 'Pago')
    .reduce((sum, o) => sum + o.value, 0)
  return {
    totalOrders: data.orders.length,
    delivered: delivered.length,
    openIncidents: data.incidents.filter((i) => i.status === 'Aberta').length,
    totalIncidents: data.incidents.length,
    revenue,
    paid,
    byDay: [...byDay.entries()].sort().slice(-14).map(([day, count]) => ({ day, count })),
    byDriver,
    byStatus: ['Pendente', 'Pronto para envio', 'Em rota', 'Com ocorrência', 'Entregue', 'Cancelado'].map(
      (status) => ({ status, count: data.orders.filter((o) => o.status === status).length }),
    ),
  }
}
