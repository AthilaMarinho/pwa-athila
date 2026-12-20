'use client'

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { api, apiDelete, apiPatch, apiPost, apiResult } from './api-client'
import { estimateEtaMin, initialsOf, nowTime, pathDistanceKm } from './geo'
import { seedCompanies, seedDrivers, seedIncidents, seedNotifications, seedOrders, seedRoutes, seedUsers } from './seed'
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
  User,
  Vehicle,
} from './types'

type Result = { ok: true; message?: string } | { ok: false; error: string }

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

export type NewOrder = Omit<Order, 'id' | 'status' | 'createdAt' | 'companyId' | 'companyName'> & {
  companyId?: string
}

interface State {
  session: Session | null
  theme: 'light' | 'dark'
  users: User[]
  companies: Company[]
  drivers: Driver[]
  orders: Order[]
  routes: DeliveryRoute[]
  incidents: Incident[]
  notifications: AppNotification[]
  orderSeq: number

  hydrate: (force?: boolean) => Promise<void>
  login: (email: string, password: string) => Promise<Result & { role?: Role; needsVerification?: boolean }>
  register: (
    p: RegisterPayload,
  ) => Promise<Result & { role?: Role; code?: string; needsVerification?: boolean; demoCode?: string }>
  logout: () => void
  setTheme: (t: 'light' | 'dark') => void
  resetDemo: () => void

  addOrder: (o: NewOrder) => string
  setOrderStatus: (id: string, status: OrderStatus) => void

  createRoute: (driverId: number, orderIds: string[], optimized: boolean) => Result
  startRoute: (routeId: string) => void
  cancelRoute: (routeId: string) => void
  completeStop: (
    orderId: string,
    options?: { proofCode?: string; paymentStatus?: 'Pendente' | 'Pago' | 'Na entrega'; paymentMethod?: string },
  ) => void
  sendLocation: (lat: number, lng: number, accuracy?: number) => void

  addDriver: (d: Omit<Driver, 'id' | 'initials' | 'rating' | 'location'>) => void
  setDriverStatus: (id: number, status: DriverStatus) => void
  removeDriver: (id: number) => void

  reportIncident: (orderId: string, driverId: number, type: IncidentType, note: string) => void
  resolveIncident: (orderId: string, opts: { reassignTo?: number; etaMin?: number; note: string }) => void

  tick: () => void
  markAllRead: () => void
  pushNotification: (title: string, meta: string, tone: Tone, role?: Role) => void
}

const genCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let c = ''
  for (let i = 0; i < 4; i++) c += chars[Math.floor(Math.random() * chars.length)]
  return `EMP-${c}`
}

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`

const initialData = () => ({
  users: seedUsers,
  companies: seedCompanies,
  drivers: seedDrivers,
  orders: seedOrders,
  routes: seedRoutes,
  incidents: seedIncidents,
  notifications: seedNotifications,
  orderSeq: 1007,
})

function routeMetrics(orderIds: string[], orders: Order[]) {
  const stops = orderIds.map((id) => orders.find((o) => o.id === id)?.neighborhood ?? '')
  const distanceKm = pathDistanceKm(stops)
  return { distanceKm, etaMin: estimateEtaMin(distanceKm, stops.length) }
}

let hydrated = false

export const useApp = create<State>()(
  persist(
    (set, get) => ({
      session: null,
      theme: 'light',
      ...initialData(),

      hydrate: async (force = false) => {
        if (hydrated && !force) return
        hydrated = true
        const data = await api<{
          companies: Company[]
          drivers: Driver[]
          orders: Order[]
          routes: DeliveryRoute[]
          incidents: Incident[]
          notifications: AppNotification[]
          orderSeq: number
        }>('/api/bootstrap')
        if (data && data.companies.length > 0) {
          set({
            companies: data.companies,
            drivers: data.drivers,
            orders: data.orders,
            routes: data.routes,
            incidents: data.incidents,
            notifications: data.notifications,
            orderSeq: data.orderSeq,
          })
        }
      },

      login: async (email, password) => {
        // API primeiro: é ela que cria a sessão segura (cookie httpOnly).
        const result = await apiResult<{ session: Session }>('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        })
        if (result.ok && result.data) {
          set({ session: result.data.session })
          await get().hydrate(true)
          return { ok: true, role: result.data.session.role }
        }
        if (!result.unreachable) {
          return {
            ok: false,
            error: result.error ?? 'E-mail ou senha inválidos.',
            needsVerification: result.status === 403,
          }
        }
        // Sem API (offline): fallback para os perfis locais de demonstração.
        const user = get().users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
        if (!user || user.password !== password) {
          return { ok: false, error: 'E-mail ou senha inválidos. Use um perfil de demonstração.' }
        }
        set({
          session: { email: user.email, name: user.name, role: user.role, companyId: user.companyId, driverId: user.driverId },
        })
        return { ok: true, role: user.role }
      },

      register: async (p) => {
        const result = await apiResult<{
          needsVerification: boolean
          email: string
          code?: string
          demoCode?: string
        }>('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify(p),
        })
        if (result.ok && result.data) {
          return {
            ok: true,
            role: p.role,
            code: result.data.code,
            needsVerification: true,
            demoCode: result.data.demoCode,
          }
        }
        if (!result.unreachable) {
          return { ok: false, error: result.error ?? 'Não foi possível criar a conta.' }
        }
        const s = get()
        if (s.users.some((u) => u.email.toLowerCase() === p.email.toLowerCase())) {
          return { ok: false, error: 'Já existe uma conta com este e-mail.' }
        }
        const user: User = { email: p.email, password: p.password, name: p.name, phone: p.phone, role: p.role }
        let code: string | undefined
        const patch: Partial<State> = {}

        if (p.role === 'company') {
          code = genCode()
          const company: Company = {
            id: uid('CMP'),
            name: p.companyName || p.name,
            cnpj: p.cnpj || '',
            segment: p.segment || 'Supermercado',
            address: p.companyAddress || '',
            verificationCode: code,
          }
          user.companyId = company.id
          user.name = company.name
          patch.companies = [...s.companies, company]
        }

        if (p.role === 'delivery') {
          if (p.employmentType === 'company') {
            const code = (p.companyCode || '').toUpperCase()
            if (!s.companies.some((c) => c.verificationCode === code)) {
              return { ok: false, error: 'Código de verificação da empresa inválido.' }
            }
          }
          const id = Math.max(0, ...s.drivers.map((d) => d.id)) + 1
          const vehicle = p.vehicle || 'Motocicleta'
          const driver: Driver = {
            id,
            name: p.name,
            initials: initialsOf(p.name),
            email: p.email,
            phone: p.phone,
            vehicle,
            plate: (p.plate || '').toUpperCase(),
            capacity: p.capacity || (vehicle === 'Motocicleta' ? 25 : vehicle === 'Carro' ? 100 : 300),
            status: 'Disponível',
            employmentType: p.employmentType || 'autonomous',
            cnhVerified: p.employmentType === 'company' || (p.cnhNumber || '').length === 11,
            location: 'Mercado Central',
            rating: 5,
          }
          user.driverId = id
          patch.drivers = [...s.drivers, driver]
        }

        if (p.role === 'admin') {
          if ((p.invite || '').toUpperCase() !== 'SMART-ADM') {
            return { ok: false, error: 'Código convite inválido (demo: SMART-ADM).' }
          }
          user.store = p.store || 'Mercado Central'
        }

        set({
          ...patch,
          users: [...s.users, user],
          session: { email: user.email, name: user.name, role: user.role, companyId: user.companyId, driverId: user.driverId },
        })
        return { ok: true, role: p.role, code }
      },

      logout: () => {
        void apiPost('/api/auth/logout')
        set({ session: null })
      },
      setTheme: (theme) => set({ theme }),
      resetDemo: () => set({ ...initialData() }),

      addOrder: (o) => {
        const s = get()
        const company = s.companies.find((c) => c.id === (o.companyId || s.session?.companyId)) ?? s.companies[0]
        const id = `PED-${s.orderSeq}`
        const order: Order = {
          ...o,
          id,
          status: 'Pendente',
          createdAt: new Date().toISOString(),
          companyId: company.id,
          companyName: company.name,
        }
        set({ orders: [order, ...s.orders], orderSeq: s.orderSeq + 1 })
        get().pushNotification(`Novo pedido ${id}`, `${order.customer} • ${order.neighborhood} • ${order.productType}`, 'neutral', 'admin')
        void apiPost('/api/orders', { ...o, companyId: company.id }).then((r) => {
          if (r) void get().hydrate(true)
        })
        return id
      },

      setOrderStatus: (id, status) => {
        set((s) => ({
          orders: s.orders.map((o) =>
            o.id === id ? { ...o, status, deliveredAt: status === 'Entregue' ? new Date().toISOString() : o.deliveredAt } : o,
          ),
        }))
        void apiPatch(`/api/orders/${id}`, { status })
      },

      createRoute: (driverId, orderIds, optimized) => {
        const s = get()
        const driver = s.drivers.find((d) => d.id === driverId)
        if (!driver) return { ok: false, error: 'Selecione um entregador.' }
        if (orderIds.length === 0) return { ok: false, error: 'Selecione ao menos um pedido.' }
        const weight = orderIds.reduce((sum, id) => sum + (s.orders.find((o) => o.id === id)?.weight ?? 0), 0)
        if (weight > driver.capacity) return { ok: false, error: 'Capacidade do veículo excedida.' }
        const n = s.routes.length + 1
        const id = `ROTA-${String(n).padStart(2, '0')}${n > 1 ? Math.random().toString(36).slice(2, 4).toUpperCase() : ''}`
        const hoods = [...new Set(orderIds.map((oid) => s.orders.find((o) => o.id === oid)?.neighborhood))].slice(0, 2)
        const route: DeliveryRoute = {
          id,
          name: `Rota ${hoods.join(' / ')}`,
          driverId,
          orderIds,
          status: 'Planejada',
          optimized,
          ...routeMetrics(orderIds, s.orders),
          progress: 0,
          createdAt: new Date().toISOString(),
        }
        set({
          routes: [route, ...s.routes],
          orders: s.orders.map((o) => (orderIds.includes(o.id) ? { ...o, routeId: id, driverId } : o)),
        })
        get().pushNotification(`${id} planejada para ${driver.name}`, `${orderIds.length} paradas • ${weight} kg`, 'success')
        void apiPost('/api/routes', { driverId, orderIds, optimized }).then((r) => {
          if (r) void get().hydrate(true)
        })
        return { ok: true, message: `${id} criada` }
      },

      startRoute: (routeId) => {
        const s = get()
        const route = s.routes.find((r) => r.id === routeId)
        if (!route) return
        set({
          routes: s.routes.map((r) => (r.id === routeId ? { ...r, status: 'Em rota', progress: 0.05 } : r)),
          orders: s.orders.map((o) => (route.orderIds.includes(o.id) && o.status !== 'Entregue' ? { ...o, status: 'Em rota' } : o)),
          drivers: s.drivers.map((d) => (d.id === route.driverId ? { ...d, status: 'Em rota' } : d)),
        })
        const driver = s.drivers.find((d) => d.id === route.driverId)
        get().pushNotification(`${routeId} iniciada por ${driver?.name ?? 'entregador'}`, `${route.orderIds.length} paradas programadas`, 'neutral')
        void apiPost(`/api/routes/${routeId}/start`)
      },

      cancelRoute: (routeId) => {
        const s = get()
        const route = s.routes.find((r) => r.id === routeId)
        if (!route || route.status !== 'Planejada') return
        set({
          routes: s.routes.filter((r) => r.id !== routeId),
          orders: s.orders.map((o) => (o.routeId === routeId ? { ...o, routeId: undefined, driverId: undefined } : o)),
        })
        void apiPost(`/api/routes/${routeId}/cancel`)
      },

      completeStop: (orderId, options) => {
        const s = get()
        const order = s.orders.find((o) => o.id === orderId)
        if (!order) return
        const orders = s.orders.map((o) =>
          o.id === orderId
            ? { ...o, status: 'Entregue' as const, deliveredAt: new Date().toISOString(), ...options }
            : o,
        )
        let routes = s.routes
        let drivers = s.drivers
        const route = s.routes.find((r) => r.id === order.routeId)
        if (route) {
          const done = route.orderIds.filter((id) => orders.find((o) => o.id === id)?.status === 'Entregue').length
          const finished = done === route.orderIds.length
          routes = s.routes.map((r) =>
            r.id === route.id ? { ...r, status: finished ? 'Concluída' : r.status, progress: done / r.orderIds.length } : r,
          )
          if (finished) drivers = s.drivers.map((d) => (d.id === route.driverId ? { ...d, status: 'Disponível', location: 'Mercado Central' } : d))
          else drivers = s.drivers.map((d) => (d.id === route.driverId ? { ...d, location: order.neighborhood } : d))
        }
        set({ orders, routes, drivers })
        get().pushNotification(`${orderId} entregue`, `${order.customer} • ${order.neighborhood} • ${nowTime()}`, 'success')
        void apiPost('/api/routes/complete-stop', { orderId, ...options })
      },

      sendLocation: (lat, lng, accuracy) => {
        const driverId = get().session?.driverId
        set((s) => ({
          drivers: s.drivers.map((d) =>
            d.id === driverId ? { ...d, lat, lng, lastLocationAt: new Date().toISOString() } : d,
          ),
        }))
        void apiPost('/api/drivers/location', { lat, lng, accuracy })
      },

      addDriver: (d) => {
        set((s) => ({
          drivers: [
            ...s.drivers,
            { ...d, id: Math.max(0, ...s.drivers.map((x) => x.id)) + 1, initials: initialsOf(d.name), rating: 5, location: 'Mercado Central' },
          ],
        }))
        void apiPost('/api/drivers', d).then((r) => {
          if (r) void get().hydrate(true)
        })
      },

      setDriverStatus: (id, status) => {
        set((s) => ({ drivers: s.drivers.map((d) => (d.id === id ? { ...d, status } : d)) }))
        void apiPatch(`/api/drivers/${id}`, { status })
      },

      removeDriver: (id) => {
        set((s) => ({ drivers: s.drivers.filter((d) => d.id !== id) }))
        void apiDelete(`/api/drivers/${id}`)
      },

      reportIncident: (orderId, driverId, type, note) => {
        const s = get()
        const incident: Incident = {
          id: uid('INC'),
          orderId,
          driverId,
          type,
          status: 'Aberta',
          note,
          time: nowTime(),
          createdAt: new Date().toISOString(),
        }
        set({
          incidents: [incident, ...s.incidents.filter((i) => !(i.orderId === orderId && i.status === 'Aberta'))],
          orders: s.orders.map((o) => (o.id === orderId ? { ...o, status: 'Com ocorrência' } : o)),
        })
        get().pushNotification(`Ocorrência em ${orderId}`, `${type}${note ? ` • ${note}` : ''}`, 'danger')
        void apiPost('/api/incidents', { orderId, driverId, type, note })
      },

      resolveIncident: (orderId, { reassignTo, etaMin, note }) => {
        const s = get()
        const open = s.incidents.find((i) => i.orderId === orderId && i.status === 'Aberta')
        const order = s.orders.find((o) => o.id === orderId)
        if (!order) return
        let routes = s.routes
        let orders = s.orders.map((o) => (o.id === orderId ? { ...o, status: 'Em rota' as const } : o))
        if (reassignTo && reassignTo !== order.driverId) {
          const target = s.routes.find((r) => r.driverId === reassignTo && r.status !== 'Concluída')
          routes = s.routes.map((r) => {
            if (r.id === order.routeId) return { ...r, orderIds: r.orderIds.filter((id) => id !== orderId) }
            if (target && r.id === target.id) return { ...r, orderIds: [...r.orderIds, orderId] }
            return r
          })
          if (!target) {
            const newRoute: DeliveryRoute = {
              id: uid('ROTA'),
              name: `Rota ${order.neighborhood}`,
              driverId: reassignTo,
              orderIds: [orderId],
              status: 'Em rota',
              optimized: false,
              ...routeMetrics([orderId], s.orders),
              progress: 0.05,
              createdAt: new Date().toISOString(),
            }
            routes = [newRoute, ...routes]
            orders = orders.map((o) => (o.id === orderId ? { ...o, routeId: newRoute.id } : o))
          } else {
            orders = orders.map((o) => (o.id === orderId ? { ...o, routeId: target.id } : o))
          }
          orders = orders.map((o) => (o.id === orderId ? { ...o, driverId: reassignTo } : o))
        }
        if (etaMin) routes = routes.map((r) => (r.orderIds.includes(orderId) ? { ...r, etaMin } : r))
        const detail = note || (reassignTo ? 'Reatribuído' : 'Resolvida')
        const incident: Incident = open
          ? { ...open, status: 'Resolvida', note: detail, time: nowTime() }
          : { id: uid('INC'), orderId, driverId: order.driverId ?? 0, type: 'Atraso no trânsito', status: 'Resolvida', note: detail, time: nowTime(), createdAt: new Date().toISOString() }
        set({
          orders,
          routes,
          drivers: reassignTo ? s.drivers.map((d) => (d.id === reassignTo ? { ...d, status: 'Em rota' } : d)) : s.drivers,
          incidents: [incident, ...s.incidents.filter((i) => i.id !== incident.id)],
        })
        get().pushNotification(`Ocorrência resolvida em ${orderId}`, detail, 'success')
        void apiPost('/api/incidents/resolve', { orderId, reassignTo, etaMin, note })
      },

      tick: () =>
        set((s) => ({
          routes: s.routes.map((r) => {
            if (r.status !== 'Em rota') return r
            const hasIncident = r.orderIds.some((id) => s.orders.find((o) => o.id === id)?.status === 'Com ocorrência')
            if (hasIncident) return r
            const next = r.progress + 0.02
            return { ...r, progress: next > 0.98 ? 0.1 : next }
          }),
        })),

      markAllRead: () => {
        set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, unread: false })) }))
        void apiPost('/api/notifications/read-all')
      },

      pushNotification: (title, meta, tone, role) =>
        set((s) => ({
          notifications: [
            { id: uid('N'), title, meta, tone, unread: true, createdAt: new Date().toISOString(), role },
            ...s.notifications,
          ].slice(0, 30),
        })),
    }),
    {
      name: 'smartmarket_state',
      version: 2,
      storage: createJSONStorage(() => localStorage),
      // Os dados operacionais vêm do banco via /api/bootstrap; no navegador
      // ficam só sessão, tema e usuários demo (fallback offline).
      partialize: (s) => ({ session: s.session, theme: s.theme, users: s.users }),
    },
  ),
)

export const ROLE_HOME: Record<Role, string> = {
  admin: '/painel',
  delivery: '/entregador',
  company: '/empresa',
}
