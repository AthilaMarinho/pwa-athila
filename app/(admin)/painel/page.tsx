'use client'

import Link from 'next/link'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { formatBRL } from '@/lib/geo'
import { hourlyBase } from '@/lib/seed'
import { useApp } from '@/lib/store'
import { OrderCard, RouteMap } from '@/components/sm/shared'
import { Badge, Icon, PageTitle, SectionHeader, Segmented, card, mutedText } from '@/components/sm/ui'

export default function PainelPage() {
  const orders = useApp((s) => s.orders)
  const drivers = useApp((s) => s.drivers)
  const routes = useApp((s) => s.routes)
  const incidents = useApp((s) => s.incidents)
  const [period, setPeriod] = useState<'today' | 'week'>('today')

  const delivered = orders.filter((o) => o.status === 'Entregue').length
  const inRoute = orders.filter((o) => o.status === 'Em rota').length
  const pending = orders.filter((o) => o.status === 'Pendente' || o.status === 'Pronto para envio').length
  const openIncidents = incidents.filter((i) => i.status === 'Aberta').length
  const active = drivers.filter((d) => d.status !== 'Offline').length
  const revenue = orders.filter((o) => o.status !== 'Cancelado').reduce((s, o) => s + o.value, 0)
  const mult = period === 'week' ? 7 : 1

  const kpis = [
    { label: 'Total de pedidos', value: orders.length * mult, icon: 'shopping_bag', hint: `${pending} aguardando envio` },
    { label: 'Em rota agora', value: inRoute, icon: 'local_shipping', hint: `${routes.filter((r) => r.status === 'Em rota').length} rotas ativas` },
    { label: 'Entregadores', value: `${active}/${drivers.length}`, icon: 'group', hint: 'ativos no turno' },
    { label: 'Taxa de entrega', value: `${orders.length ? Math.round((delivered / orders.length) * 100) : 0}%`, icon: 'task_alt', hint: `${delivered} concluídas` },
  ]

  const bars = hourlyBase.map((h) => (period === 'today' ? h.today : h.week))
  const max = Math.max(...bars, 1)
  const live = routes.filter((r) => r.status !== 'Concluída')

  return (
    <>
      <PageTitle
        title="Painel operacional"
        subtitle={new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
        action={
          <div className="w-44">
            <Segmented label="Período" value={period} onChange={setPeriod} options={[{ value: 'today', label: 'Hoje' }, { value: 'week', label: 'Semana' }]} />
          </div>
        }
      />

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md" aria-label="Indicadores">
        {kpis.map((k) => (
          <div key={k.label} className={cn(card, 'p-gutter-md flex flex-col gap-gutter-xs')}>
            <div className="flex items-center justify-between">
              <h2 className={mutedText}>{k.label}</h2>
              <Icon name={k.icon} className="text-primary-dark dark:text-primary text-[18px]" />
            </div>
            <span className="font-display text-headline-lg text-on-surface dark:text-on-secondary tabular-nums">{k.value}</span>
            <span className={mutedText}>{k.hint}</span>
          </div>
        ))}
      </section>

      {openIncidents > 0 && (
        <Link
          href="/monitoramento"
          className="p-gutter-md rounded-lg bg-danger-container text-on-danger-container flex items-center gap-gutter-md hover:opacity-95"
        >
          <Icon name="warning" filled />
          <span className="flex-1 font-label text-label-lg">
            {openIncidents} {openIncidents === 1 ? 'ocorrência aberta' : 'ocorrências abertas'} aguardando tratativa
          </span>
          <Icon name="chevron_right" />
        </Link>
      )}

      <div className="grid lg:grid-cols-3 gap-gutter-lg lg:gap-gutter-xl">
        <section className={cn(card, 'p-gutter-md flex flex-col gap-gutter-md lg:col-span-2')}>
          <SectionHeader title="Entregas por horário" action={<span className={mutedText}>Faturamento {formatBRL(revenue * mult)}</span>} />
          <div className="flex items-end gap-gutter-md h-36" role="img" aria-label="Gráfico de entregas por horário">
            {bars.map((v, i) => (
              <div key={hourlyBase[i].label} className="flex-1 flex flex-col items-center gap-gutter-xs h-full justify-end">
                <span className="font-mono text-mono-sm text-on-surface-variant dark:text-primary-container">{v}</span>
                <div
                  className="w-full max-w-12 rounded-t-sm bg-primary transition-all duration-surface-enter"
                  style={{ height: `${(v / max) * 100}%` }}
                />
                <span className={mutedText}>{hourlyBase[i].label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className={cn(card, 'p-gutter-md flex flex-col gap-gutter-md')}>
          <SectionHeader title="Status da frota" />
          {(['Disponível', 'Em rota', 'Pausado', 'Offline'] as const).map((s) => {
            const n = drivers.filter((d) => d.status === s).length
            return (
              <div key={s} className="flex flex-col gap-gutter-xs">
                <div className="flex justify-between font-body text-body-sm text-on-surface dark:text-on-secondary">
                  <span>{s}</span>
                  <span className="tabular-nums">{n}</span>
                </div>
                <div className="h-2 rounded-full bg-surface-container dark:bg-secondary overflow-hidden">
                  <div
                    className={cn('h-full rounded-full', s === 'Disponível' ? 'bg-primary' : s === 'Em rota' ? 'bg-warning' : 'bg-neutral-40')}
                    style={{ width: `${drivers.length ? (n / drivers.length) * 100 : 0}%` }}
                  />
                </div>
              </div>
            )
          })}
        </section>
      </div>

      <div className="grid lg:grid-cols-2 gap-gutter-lg lg:gap-gutter-xl">
        <section className="flex flex-col gap-gutter-md">
          <SectionHeader
            title="Rotas em andamento"
            action={
              <Link href="/monitoramento" className="font-label text-label-sm text-primary-dark dark:text-primary hover:underline">
                Ao vivo
              </Link>
            }
          />
          <RouteMap routes={live} orders={orders} drivers={drivers} className="aspect-[9/5]" />
        </section>
        <section className="flex flex-col gap-gutter-md">
          <SectionHeader
            title="Pedidos recentes"
            action={
              <Link href="/pedidos" className="font-label text-label-sm text-primary-dark dark:text-primary hover:underline">
                Ver todos
              </Link>
            }
          />
          <div className="flex flex-col gap-gutter-sm">
            {orders.slice(0, 4).map((o) => (
              <OrderCard key={o.id} order={o} compact />
            ))}
          </div>
          {pending > 0 && (
            <Link href="/rotas" className="self-start">
              <Badge tone="warning">{pending} pedidos prontos para roteirizar →</Badge>
            </Link>
          )}
        </section>
      </div>
    </>
  )
}
