'use client'

import { useMemo, useState } from 'react'
import { cn } from '@/lib/utils'
import { estimateEtaMin, formatKm, optimizeOrder, pathDistanceKm } from '@/lib/geo'
import { useApp } from '@/lib/store'
import { OrderCard, RouteMap } from '@/components/sm/shared'
import { Badge, EmptyState, Icon, PageTitle, SectionHeader, Switch, btnPrimary, btnSmall, card, mutedText, toast } from '@/components/sm/ui'

export default function RotasPage() {
  const orders = useApp((s) => s.orders)
  const drivers = useApp((s) => s.drivers)
  const routes = useApp((s) => s.routes)
  const createRoute = useApp((s) => s.createRoute)
  const startRoute = useApp((s) => s.startRoute)
  const cancelRoute = useApp((s) => s.cancelRoute)

  const [driverId, setDriverId] = useState<number | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [optimize, setOptimize] = useState(true)

  const available = orders.filter((o) => (o.status === 'Pronto para envio' || o.status === 'Pendente') && !o.routeId)
  const freeDrivers = drivers.filter((d) => d.status === 'Disponível' && !routes.some((r) => r.driverId === d.id && r.status !== 'Concluída'))
  const driver = drivers.find((d) => d.id === driverId)

  const picked = useMemo(() => {
    const list = selected.map((id) => orders.find((o) => o.id === id)!).filter(Boolean)
    return optimize ? optimizeOrder(list) : list
  }, [selected, orders, optimize])

  const weight = picked.reduce((s, o) => s + o.weight, 0)
  const km = pathDistanceKm(picked.map((o) => o.neighborhood))
  const naiveKm = pathDistanceKm(selected.map((id) => orders.find((o) => o.id === id)?.neighborhood ?? ''))
  const over = driver ? weight > driver.capacity : false
  const hasCold = picked.some((o) => o.productType !== 'Comum')
  const preview = {
    id: 'preview',
    name: '',
    driverId: driverId ?? 0,
    orderIds: picked.map((o) => o.id),
    status: 'Planejada' as const,
    optimized: optimize,
    distanceKm: km,
    etaMin: 0,
    progress: 0,
    createdAt: '',
  }

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  const submit = () => {
    if (!driverId) return toast('Selecione um entregador')
    const r = createRoute(driverId, picked.map((o) => o.id), optimize)
    if (!r.ok) return toast(r.error)
    toast(r.message ?? 'Rota criada')
    setSelected([])
    setDriverId(null)
  }

  return (
    <>
      <PageTitle title="Rotas" subtitle="Monte, otimize e despache rotas de entrega" />

      <div className="grid lg:grid-cols-5 gap-gutter-lg lg:gap-gutter-xl">
        <section className="lg:col-span-3 flex flex-col gap-gutter-md">
          <SectionHeader title="1. Entregador" />
          {freeDrivers.length === 0 ? (
            <EmptyState icon="person_off" title="Nenhum entregador disponível" text="Altere o status de alguém na Equipe." />
          ) : (
            <div className="flex gap-gutter-sm overflow-x-auto -mx-page-margin px-page-margin pb-1 lg:mx-0 lg:px-0 lg:flex-wrap">
              {freeDrivers.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={driverId === d.id}
                  onClick={() => setDriverId(d.id)}
                  className={cn(
                    card,
                    'shrink-0 p-gutter-md flex items-center gap-gutter-sm text-left transition-colors duration-state-change min-w-48',
                    driverId === d.id && 'border-primary-dark ring-2 ring-primary/20',
                  )}
                >
                  <span className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container font-label text-label-lg flex items-center justify-center">
                    {d.initials}
                  </span>
                  <span className="flex flex-col">
                    <span className="font-title text-title-md text-on-surface dark:text-on-secondary">{d.name}</span>
                    <span className={mutedText}>
                      {d.vehicle} • até {d.capacity} kg
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}

          <SectionHeader
            title={`2. Pedidos (${selected.length})`}
            action={
              available.length > 0 && (
                <button
                  type="button"
                  className="font-label text-label-sm text-primary-dark dark:text-primary hover:underline"
                  onClick={() => setSelected(selected.length === available.length ? [] : available.map((o) => o.id))}
                >
                  {selected.length === available.length ? 'Limpar' : 'Selecionar todos'}
                </button>
              )
            }
          />
          {available.length === 0 ? (
            <EmptyState icon="inventory_2" title="Nada para roteirizar" text="Todos os pedidos já estão em rotas." />
          ) : (
            <div className="grid md:grid-cols-2 gap-gutter-sm">
              {available.map((o) => (
                <OrderCard key={o.id} order={o} selected={selected.includes(o.id)} onClick={() => toggle(o.id)} />
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-2 flex flex-col gap-gutter-md lg:sticky lg:top-24 lg:self-start">
          <SectionHeader title="3. Resumo da rota" />
          <RouteMap routes={picked.length ? [preview] : []} orders={orders} drivers={drivers} className="aspect-[9/5]" />
          <div className={cn(card, 'p-gutter-md flex flex-col gap-gutter-md')}>
            <div className="flex items-center justify-between gap-gutter-md">
              <div className="flex flex-col">
                <span className="font-title text-title-md text-on-surface dark:text-on-secondary">Otimizar sequência</span>
                <span className={mutedText}>Prioridade alta primeiro + menor distância</span>
              </div>
              <Switch checked={optimize} onChange={setOptimize} label="Otimizar sequência" />
            </div>
            <div className="grid grid-cols-3 gap-gutter-sm text-center">
              {[
                ['Distância', formatKm(km)],
                ['Tempo est.', `${estimateEtaMin(km, picked.length)} min`],
                ['Carga', `${weight}${driver ? `/${driver.capacity}` : ''} kg`],
              ].map(([k, v]) => (
                <div key={k} className="p-gutter-sm rounded-md bg-surface-container-low dark:bg-secondary">
                  <div className={mutedText}>{k}</div>
                  <div className={cn('font-title text-title-md tabular-nums', k === 'Carga' && over ? 'text-danger' : 'text-on-surface dark:text-on-secondary')}>{v}</div>
                </div>
              ))}
            </div>
            {optimize && picked.length > 1 && naiveKm > km && (
              <Badge tone="success">Economia de {formatKm(naiveKm - km)} com a otimização</Badge>
            )}
            {hasCold && <Badge tone="warning">Contém refrigerados/congelados — use caixa térmica</Badge>}
            {over && <Badge tone="danger">Carga acima da capacidade do veículo</Badge>}
            {picked.length > 0 && (
              <ol className="flex flex-col gap-gutter-xs">
                {picked.map((o, i) => (
                  <li key={o.id} className="flex items-center gap-gutter-sm font-body text-body-sm text-on-surface dark:text-on-secondary">
                    <span className="w-5 h-5 rounded-full bg-secondary text-on-secondary dark:bg-primary-dark flex items-center justify-center font-label text-label-sm">
                      {i + 1}
                    </span>
                    <span className="flex-1 truncate">
                      {o.neighborhood} — {o.customer}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant dark:text-primary-container">{o.window.split(' ')[0]}</span>
                  </li>
                ))}
              </ol>
            )}
            <button type="button" onClick={submit} disabled={!driverId || !picked.length || over} className={cn(btnPrimary, 'w-full')}>
              <Icon name="alt_route" className="text-[18px]" />
              Criar rota
            </button>
          </div>
        </section>
      </div>

      <section className="flex flex-col gap-gutter-md">
        <SectionHeader title="Rotas do dia" />
        {routes.length === 0 ? (
          <EmptyState icon="route" title="Nenhuma rota criada" />
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
            {routes.map((r) => {
              const d = drivers.find((x) => x.id === r.driverId)
              const done = r.orderIds.filter((id) => orders.find((o) => o.id === id)?.status === 'Entregue').length
              return (
                <article key={r.id} className={cn(card, 'p-gutter-md flex flex-col gap-gutter-sm')}>
                  <div className="flex items-start justify-between gap-gutter-sm">
                    <div className="flex flex-col min-w-0">
                      <span className="font-mono text-mono-sm text-on-surface-variant dark:text-primary-container">{r.id}</span>
                      <span className="font-title text-title-md text-on-surface dark:text-on-secondary truncate">{r.name}</span>
                    </div>
                    <Badge tone={r.status === 'Concluída' ? 'success' : r.status === 'Em rota' ? 'warning' : 'neutral'}>{r.status}</Badge>
                  </div>
                  <p className={mutedText}>
                    {d?.name ?? '—'} • {r.orderIds.length} paradas • {formatKm(r.distanceKm)} • {r.etaMin} min
                  </p>
                  <div className="h-2 rounded-full bg-surface-container dark:bg-secondary overflow-hidden" aria-label={`${done} de ${r.orderIds.length} entregues`}>
                    <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${r.orderIds.length ? (done / r.orderIds.length) * 100 : 0}%` }} />
                  </div>
                  {r.status === 'Planejada' && (
                    <div className="flex gap-gutter-sm">
                      <button
                        type="button"
                        className={cn(btnSmall, 'bg-primary-dark text-on-primary-dark flex-1')}
                        onClick={() => {
                          startRoute(r.id)
                          toast(`${r.id} despachada`)
                        }}
                      >
                        <Icon name="send" className="text-[16px]" />
                        Despachar
                      </button>
                      <button
                        type="button"
                        className={cn(btnSmall, 'bg-danger-container text-on-danger-container')}
                        onClick={() => {
                          cancelRoute(r.id)
                          toast('Rota desfeita')
                        }}
                      >
                        Desfazer
                      </button>
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </>
  )
}
