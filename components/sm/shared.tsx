'use client'

import { useState, type FormEvent } from 'react'
import { cn } from '@/lib/utils'
import { NEIGHBORHOOD_NAMES, ORIGIN, ORIGIN_NAME, formatBRL, pointFor, type Point } from '@/lib/geo'
import { useApp, type NewOrder } from '@/lib/store'
import type { DeliveryRoute, Driver, Order, Priority, ProductType } from '@/lib/types'
import { Badge, Field, Icon, Segmented, btnPrimary, card, inputCls, mutedText, statusTone } from './ui'

const productIcon: Record<ProductType, string> = { Comum: 'inventory_2', Refrigerado: 'kitchen', Congelado: 'ac_unit' }

export function OrderCard({ order, onClick, selected, compact }: { order: Order; onClick?: () => void; selected?: boolean; compact?: boolean }) {
  const Wrapper = onClick ? 'button' : 'div'
  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        card,
        'w-full text-left p-gutter-md flex flex-col gap-gutter-sm transition-colors duration-state-change',
        onClick && 'hover:border-primary-dark',
        selected && 'border-primary-dark ring-2 ring-primary/20',
      )}
    >
      <div className="flex items-start justify-between gap-gutter-sm">
        <div className="flex flex-col min-w-0">
          <span className="font-mono text-mono-sm text-on-surface-variant dark:text-primary-container">{order.id}</span>
          <span className="font-title text-title-md text-on-surface dark:text-on-secondary truncate">{order.customer}</span>
        </div>
        <Badge tone={statusTone[order.status]}>{order.status}</Badge>
      </div>
      {!compact && (
        <p className={cn(mutedText, 'flex items-center gap-gutter-xs')}>
          <Icon name="location_on" className="text-[16px]" />
          <span className="truncate">
            {order.address} — {order.neighborhood}
          </span>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-gutter-sm font-body text-body-sm text-on-surface-variant dark:text-primary-container">
        <span className="inline-flex items-center gap-1">
          <Icon name={productIcon[order.productType]} className="text-[16px]" />
          {order.productType}
        </span>
        <span className="inline-flex items-center gap-1">
          <Icon name="schedule" className="text-[16px]" />
          {order.window}
        </span>
        <span className="inline-flex items-center gap-1">
          <Icon name="scale" className="text-[16px]" />
          {order.weight} kg
        </span>
        {order.priority === 'Alta' && <Badge tone="warning">Prioridade</Badge>}
      </div>
    </Wrapper>
  )
}

export function OrderForm({ onDone, companyId }: { onDone: (id: string) => void; companyId?: string }) {
  const addOrder = useApp((s) => s.addOrder)
  const [productType, setProductType] = useState<ProductType>('Comum')
  const [priority, setPriority] = useState<Priority>('Normal')

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const o: NewOrder = {
      customer: String(f.get('customer')).trim(),
      customerPhone: String(f.get('phone')).trim(),
      address: String(f.get('address')).trim(),
      neighborhood: String(f.get('neighborhood')),
      priority,
      productType,
      weight: Math.max(1, Number(f.get('weight')) || 1),
      value: Math.max(0, Number(f.get('value')) || 0),
      window: String(f.get('window')),
      notes: String(f.get('notes') || '').trim() || undefined,
      companyId,
    }
    onDone(addOrder(o))
    e.currentTarget.reset()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-gutter-md">
      <div className="grid md:grid-cols-2 gap-gutter-md">
        <Field label="Cliente">
          <input name="customer" required minLength={3} className={inputCls} placeholder="Nome completo" />
        </Field>
        <Field label="Telefone">
          <input name="phone" required type="tel" className={inputCls} placeholder="(85) 99999-0000" />
        </Field>
        <Field label="Endereço">
          <input name="address" required className={inputCls} placeholder="Rua, número" />
        </Field>
        <Field label="Bairro">
          <select name="neighborhood" required className={inputCls} defaultValue="Aldeota">
            {NEIGHBORHOOD_NAMES.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-lg text-on-surface dark:text-on-secondary">Tipo de produto</span>
        <Segmented
          label="Tipo de produto"
          value={productType}
          onChange={setProductType}
          options={[
            { value: 'Comum', label: 'Comum' },
            { value: 'Refrigerado', label: 'Refrigerado' },
            { value: 'Congelado', label: 'Congelado' },
          ]}
        />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-gutter-md">
        <Field label="Peso (kg)">
          <input name="weight" required type="number" min={1} max={300} defaultValue={5} className={inputCls} />
        </Field>
        <Field label="Valor (R$)">
          <input name="value" required type="number" min={0} step="0.01" defaultValue={100} className={inputCls} />
        </Field>
        <Field label="Janela">
          <select name="window" className={inputCls} defaultValue="10:00 - 11:00">
            {['08:00 - 09:00', '09:00 - 11:00', '10:00 - 11:00', '11:00 - 12:00', '12:00 - 14:00', '14:00 - 16:00', '16:00 - 18:00'].map((w) => (
              <option key={w}>{w}</option>
            ))}
          </select>
        </Field>
      </div>
      <div className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-lg text-on-surface dark:text-on-secondary">Prioridade</span>
        <Segmented
          label="Prioridade"
          value={priority}
          onChange={setPriority}
          options={[
            { value: 'Normal', label: 'Normal' },
            { value: 'Alta', label: 'Alta' },
          ]}
        />
      </div>
      <Field label="Observações">
        <textarea name="notes" rows={2} className={inputCls} placeholder="Ponto de referência, instruções…" />
      </Field>
      <button type="submit" className={cn(btnPrimary, 'w-full')}>
        <Icon name="add" className="text-[18px]" />
        Cadastrar pedido
      </button>
    </form>
  )
}

function lerp(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
}

export function positionOnRoute(route: DeliveryRoute, orders: Order[]): Point {
  const pts = [ORIGIN, ...route.orderIds.map((id) => pointFor(orders.find((o) => o.id === id)?.neighborhood ?? ''))]
  if (pts.length < 2) return ORIGIN
  const lens = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y))
  const total = lens.reduce((a, b) => a + b, 0) || 1
  let d = route.progress * total
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i]) return lerp(pts[i], pts[i + 1], lens[i] ? d / lens[i] : 0)
    d -= lens[i]
  }
  return pts[pts.length - 1]
}

const ROUTE_STROKES = ['#16A36A', '#F2A93B', '#107A50', '#E45757', '#55615C']

export function RouteMap({
  routes,
  orders,
  drivers,
  selectedDriverId,
  onSelectDriver,
  className,
  highlightOrderIds,
}: {
  routes: DeliveryRoute[]
  orders: Order[]
  drivers: Driver[]
  selectedDriverId?: number
  onSelectDriver?: (id: number) => void
  className?: string
  highlightOrderIds?: string[]
}) {
  const stopOrders = orders.filter(
    (o) => highlightOrderIds?.includes(o.id) || routes.some((r) => r.orderIds.includes(o.id)),
  )
  return (
    <div className={cn('relative w-full rounded-lg overflow-hidden bg-surface-container-low dark:bg-secondary border border-border dark:border-on-surface-variant', className)}>
      <svg viewBox="0 0 360 200" className="w-full h-full" role="img" aria-label="Mapa esquemático das rotas de entrega">
        <g stroke="currentColor" className="text-border dark:text-on-surface-variant" strokeWidth="6" strokeLinecap="round">
          <line x1="0" y1="60" x2="360" y2="40" />
          <line x1="0" y1="150" x2="360" y2="170" />
          <line x1="120" y1="0" x2="100" y2="200" />
          <line x1="240" y1="0" x2="270" y2="200" />
          <line x1="0" y1="105" x2="360" y2="110" strokeWidth="3" />
          <line x1="180" y1="0" x2="190" y2="200" strokeWidth="3" />
        </g>
        {routes.map((r, i) => {
          const pts = [ORIGIN, ...r.orderIds.map((id) => pointFor(orders.find((o) => o.id === id)?.neighborhood ?? ''))]
          return (
            <polyline
              key={r.id}
              points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke={ROUTE_STROKES[i % ROUTE_STROKES.length]}
              strokeWidth={selectedDriverId === r.driverId ? 4 : 2.5}
              strokeDasharray={r.status === 'Planejada' ? '6 4' : undefined}
              strokeLinejoin="round"
              opacity={selectedDriverId && selectedDriverId !== r.driverId ? 0.35 : 1}
            />
          )
        })}
        <g>
          <rect x={ORIGIN.x - 9} y={ORIGIN.y - 9} width="18" height="18" rx="4" fill="#142D27" />
          <text x={ORIGIN.x} y={ORIGIN.y + 4} textAnchor="middle" fontSize="10" fill="#fff" fontWeight="700">
            M
          </text>
          <text x={ORIGIN.x} y={ORIGIN.y + 22} textAnchor="middle" fontSize="8" className="fill-on-surface-variant dark:fill-primary-container">
            {ORIGIN_NAME}
          </text>
        </g>
        {stopOrders.map((o) => {
          const p = pointFor(o.neighborhood)
          const fill = o.status === 'Entregue' ? '#16A36A' : o.status === 'Com ocorrência' ? '#E45757' : '#FFFFFF'
          return (
            <g key={o.id}>
              <circle cx={p.x} cy={p.y} r="5" fill={fill} stroke="#142D27" strokeWidth="1.5" />
              <text x={p.x} y={p.y - 9} textAnchor="middle" fontSize="7.5" className="fill-on-surface-variant dark:fill-primary-container">
                {o.neighborhood}
              </text>
            </g>
          )
        })}
        {routes
          .filter((r) => r.status === 'Em rota')
          .map((r) => {
            const d = drivers.find((x) => x.id === r.driverId)
            if (!d) return null
            const p = positionOnRoute(r, orders)
            const active = selectedDriverId === d.id
            return (
              <g
                key={r.id}
                transform={`translate(${p.x},${p.y})`}
                className={onSelectDriver ? 'cursor-pointer' : undefined}
                onClick={() => onSelectDriver?.(d.id)}
                style={{ transition: 'transform 900ms linear' }}
              >
                <circle r={active ? 13 : 11} fill={active ? '#16A36A' : '#142D27'} stroke="#fff" strokeWidth="2" />
                <text y="3.5" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fff">
                  {d.initials}
                </text>
              </g>
            )
          })}
      </svg>
      <div className="absolute bottom-gutter-sm left-gutter-sm flex gap-gutter-sm font-label text-label-sm text-on-surface-variant dark:text-primary-container bg-surface/85 dark:bg-on-background/85 rounded-md px-gutter-sm py-1">
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-primary" /> Entregue
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-danger" /> Ocorrência
        </span>
      </div>
    </div>
  )
}

export function OrderDetail({ order, drivers }: { order: Order; drivers: Driver[] }) {
  const driver = drivers.find((d) => d.id === order.driverId)
  const rows: [string, string][] = [
    ['Empresa', order.companyName],
    ['Telefone', order.customerPhone],
    ['Endereço', `${order.address} — ${order.neighborhood}`],
    ['Janela', order.window],
    ['Produto', `${order.productType} • ${order.weight} kg`],
    ['Valor', formatBRL(order.value)],
    ['Entregador', driver ? `${driver.name} (${driver.vehicle})` : 'Não atribuído'],
    ['Rota', order.routeId ?? '—'],
  ]
  return (
    <dl className="grid grid-cols-1 gap-gutter-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-start justify-between gap-gutter-md border-b border-border dark:border-on-surface-variant pb-gutter-sm">
          <dt className={mutedText}>{k}</dt>
          <dd className="font-body text-body-md text-on-surface dark:text-on-secondary text-right">{v}</dd>
        </div>
      ))}
      {order.notes && (
        <div className="p-gutter-sm rounded-md bg-surface-container-low dark:bg-secondary font-body text-body-sm text-on-surface dark:text-on-secondary">
          {order.notes}
        </div>
      )}
    </dl>
  )
}

export function DriverAvatar({ driver, size = 'md' }: { driver: Pick<Driver, 'initials' | 'status'>; size?: 'md' | 'lg' }) {
  const dot = { 'Disponível': 'bg-primary', 'Em rota': 'bg-warning', Pausado: 'bg-neutral-40', Offline: 'bg-border' }[driver.status]
  return (
    <div className="relative shrink-0">
      <div
        className={cn(
          'rounded-full bg-primary-container text-on-primary-container font-label flex items-center justify-center',
          size === 'lg' ? 'w-14 h-14 text-headline-md' : 'w-10 h-10 text-label-lg',
        )}
      >
        {driver.initials}
      </div>
      <span className={cn('absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-surface dark:border-on-background', dot)} />
    </div>
  )
}
