'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { useApp } from '@/lib/store'
import type { IncidentType } from '@/lib/types'
import { DriverAvatar, RouteMap } from '@/components/sm/shared'
import { Badge, Chip, EmptyState, Field, Icon, PageTitle, SectionHeader, Sheet, btnPrimary, btnSmall, card, inputCls, mutedText, toast } from '@/components/sm/ui'

const INCIDENT_TYPES: IncidentType[] = ['Atraso no trânsito', 'Problema mecânico', 'Acidente', 'Cliente ausente', 'Endereço não localizado', 'Produto avariado']

export default function MonitoramentoPage() {
  const orders = useApp((s) => s.orders)
  const drivers = useApp((s) => s.drivers)
  const routes = useApp((s) => s.routes)
  const incidents = useApp((s) => s.incidents)
  const hydrate = useApp((s) => s.hydrate)
  const reportIncident = useApp((s) => s.reportIncident)
  const resolveIncident = useApp((s) => s.resolveIncident)

  const [live, setLive] = useState(true)
  const [filter, setFilter] = useState<'Todos' | 'Em rota' | 'Com ocorrência' | 'Disponível'>('Todos')
  const [selected, setSelected] = useState<number | undefined>()
  const [treatOrderId, setTreatOrderId] = useState<string | null>(null)
  const [reassign, setReassign] = useState<number | ''>('')
  const [note, setNote] = useState('')
  const [eta, setEta] = useState(20)

  useEffect(() => {
    if (!live) return
    void hydrate(true)
    const t = setInterval(() => void hydrate(true), 10000)
    return () => clearInterval(t)
  }, [live, hydrate])

  const activeRoutes = routes.filter((r) => r.status === 'Em rota')
  const open = incidents.filter((i) => i.status === 'Aberta')
  const history = incidents.filter((i) => i.status === 'Resolvida')

  const rows = drivers
    .map((d) => {
      const route = activeRoutes.find((r) => r.driverId === d.id)
      const inc = open.find((i) => i.driverId === d.id)
      return { d, route, inc }
    })
    .filter(({ d, route, inc }) =>
      filter === 'Todos' ? d.status !== 'Offline' : filter === 'Em rota' ? !!route : filter === 'Com ocorrência' ? !!inc : d.status === 'Disponível',
    )

  const treatOrder = orders.find((o) => o.id === treatOrderId)
  const treatInc = open.find((i) => i.orderId === treatOrderId)
  const freeDrivers = drivers.filter((d) => d.status === 'Disponível' && d.id !== treatInc?.driverId)

  const simulate = () => {
    const route = activeRoutes[Math.floor(Math.random() * activeRoutes.length)]
    const pending = route?.orderIds.find((id) => orders.find((o) => o.id === id)?.status === 'Em rota')
    if (!route || !pending) return toast('Nenhuma rota ativa para simular')
    reportIncident(pending, route.driverId, INCIDENT_TYPES[Math.floor(Math.random() * INCIDENT_TYPES.length)], 'Ocorrência simulada')
    toast('Ocorrência simulada registrada')
  }

  const resolve = () => {
    if (!treatOrderId) return
    if (!note.trim()) return toast('Descreva a tratativa')
    resolveIncident(treatOrderId, { reassignTo: reassign === '' ? undefined : reassign, etaMin: eta, note: note.trim() })
    toast('Ocorrência resolvida')
    setTreatOrderId(null)
    setNote('')
    setReassign('')
  }

  return (
    <>
      <PageTitle
        title="Monitoramento ao vivo"
        subtitle={`${activeRoutes.length} rotas ativas • ${open.length} ocorrências abertas`}
        action={
          <button
            type="button"
            onClick={() => setLive((v) => !v)}
            aria-pressed={live}
            className={cn(btnSmall, 'py-gutter-sm', live ? 'bg-success-container text-on-success-container' : 'border border-border text-on-surface dark:text-on-secondary')}
          >
            <span className={cn('w-2 h-2 rounded-full', live ? 'bg-primary animate-pulse' : 'bg-neutral-40')} />
            {live ? 'Ao vivo' : 'Pausado'}
          </button>
        }
      />

      <div className="grid lg:grid-cols-5 gap-gutter-lg lg:gap-gutter-xl">
        <section className="lg:col-span-3 flex flex-col gap-gutter-md">
          <SectionHeader title="Mapa de entregas" />
          <RouteMap
            routes={activeRoutes}
            orders={orders}
            drivers={drivers}
            selectedDriverId={selected}
            onSelectDriver={(id) => setSelected((s) => (s === id ? undefined : id))}
            className="aspect-[9/5]"
          />
          <div className={cn(card, 'p-gutter-md flex items-center justify-between gap-gutter-md')}>
            <div className="flex flex-col">
              <span className="font-title text-title-md text-on-surface dark:text-on-secondary">Simulação rápida</span>
              <span className={mutedText}>Gere uma ocorrência para testar o fluxo</span>
            </div>
            <button type="button" onClick={simulate} className={cn(btnSmall, 'bg-warning-container text-on-warning-container py-gutter-sm')}>
              <Icon name="bolt" className="text-[16px]" />
              Simular
            </button>
          </div>

          <section className="flex flex-col gap-gutter-sm">
            <h2 className="font-label text-label-sm text-on-surface-variant dark:text-primary-container uppercase tracking-wider px-gutter-xs">Histórico de ocorrências</h2>
            {history.length === 0 ? (
              <p className={mutedText}>Nenhuma ocorrência resolvida ainda.</p>
            ) : (
              history.slice(0, 6).map((i) => (
                <div key={i.id} className={cn(card, 'p-gutter-md flex items-start gap-gutter-sm')}>
                  <Icon name="check_circle" className="text-primary-dark dark:text-primary" filled />
                  <div className="flex-1 min-w-0">
                    <p className="font-label text-label-lg text-on-surface dark:text-on-secondary">
                      {i.type} • <span className="font-mono">{i.orderId}</span>
                    </p>
                    <p className={mutedText}>{i.note}</p>
                  </div>
                  <span className="font-mono text-mono-sm text-on-surface-variant dark:text-primary-container">{i.time}</span>
                </div>
              ))
            )}
          </section>
        </section>

        <section className="lg:col-span-2 flex flex-col gap-gutter-md">
          <div className="flex gap-gutter-sm overflow-x-auto -mx-page-margin px-page-margin pb-1 lg:mx-0 lg:px-0 lg:flex-wrap">
            {(['Todos', 'Em rota', 'Com ocorrência', 'Disponível'] as const).map((f) => (
              <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
                {f}
              </Chip>
            ))}
          </div>
          {rows.length === 0 && <EmptyState icon="person_search" title="Nenhum entregador neste filtro" />}
          {rows.map(({ d, route, inc }) => {
            const done = route ? route.orderIds.filter((id) => orders.find((o) => o.id === id)?.status === 'Entregue').length : 0
            return (
              <article
                key={d.id}
                className={cn(
                  card,
                  'p-gutter-md flex flex-col gap-gutter-sm',
                  selected === d.id && 'border-primary-dark ring-2 ring-primary/20',
                  inc && 'border-danger',
                )}
              >
                <button type="button" className="flex items-center gap-gutter-md text-left" onClick={() => setSelected((s) => (s === d.id ? undefined : d.id))}>
                  <DriverAvatar driver={d} />
                  <div className="flex-1 min-w-0">
                    <p className="font-title text-title-md text-on-surface dark:text-on-secondary truncate">{d.name}</p>
                    <p className={cn(mutedText, 'truncate')}>
                      {route ? `${route.id} • ${done}/${route.orderIds.length} entregas • ${d.location}` : `${d.status} • ${d.location}`}
                    </p>
                  </div>
                  {inc ? <Badge tone="danger">Ocorrência</Badge> : <Badge tone={route ? 'warning' : 'success'}>{d.status}</Badge>}
                </button>
                {route && (
                  <div className="h-1.5 rounded-full bg-surface-container dark:bg-secondary overflow-hidden">
                    <div className="h-full bg-primary rounded-full transition-all duration-surface-enter" style={{ width: `${Math.round(route.progress * 100)}%` }} />
                  </div>
                )}
                {inc && (
                  <div className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-danger-container text-on-danger-container">
                    <span className="font-body text-body-sm">
                      {inc.type} • {inc.orderId}
                    </span>
                    <button type="button" onClick={() => setTreatOrderId(inc.orderId)} className="font-label text-label-sm underline">
                      Tratar
                    </button>
                  </div>
                )}
              </article>
            )
          })}
        </section>
      </div>

      <Sheet open={!!treatOrder} onClose={() => setTreatOrderId(null)} title="Tratar ocorrência">
        {treatOrder && treatInc && (
          <>
            <div className="p-gutter-md rounded-lg bg-surface-container-low dark:bg-secondary border border-border dark:border-on-surface-variant flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <span className="font-title text-title-md text-on-surface dark:text-on-secondary">{treatOrder.customer}</span>
                <Badge tone="danger">{treatInc.type}</Badge>
              </div>
              <p className={mutedText}>
                {treatOrder.address} — {treatOrder.neighborhood} • {treatOrder.window}
              </p>
              <div className="flex gap-gutter-sm">
                <a href={`tel:${treatOrder.customerPhone.replace(/\D/g, '')}`} className={cn(btnSmall, 'flex-1 border border-border text-on-surface dark:text-on-secondary py-gutter-sm')}>
                  <Icon name="call" className="text-[16px]" />
                  Ligar
                </a>
                <a
                  href={`https://wa.me/55${treatOrder.customerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá ${treatOrder.customer}, sobre seu pedido ${treatOrder.id}: houve um imprevisto e já estamos tratando.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(btnSmall, 'flex-1 border border-border text-on-surface dark:text-on-secondary py-gutter-sm')}
                >
                  <Icon name="chat" className="text-[16px]" />
                  Avisar cliente
                </a>
              </div>
            </div>
            <Field label="Reatribuir entrega (opcional)">
              <select className={inputCls} value={reassign} onChange={(e) => setReassign(e.target.value ? Number(e.target.value) : '')}>
                <option value="">Manter entregador atual</option>
                {freeDrivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} — {d.vehicle}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={`Nova previsão: ${eta} min`}>
              <input type="range" min={5} max={90} step={5} value={eta} onChange={(e) => setEta(Number(e.target.value))} className="accent-primary-dark w-full" />
            </Field>
            <Field label="Tratativa">
              <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} placeholder="Ex.: Cliente avisado, nova tentativa às 15h" />
            </Field>
            <button type="button" onClick={resolve} className={cn(btnPrimary, 'w-full')}>
              <Icon name="task_alt" className="text-[18px]" />
              Resolver ocorrência
            </button>
          </>
        )}
      </Sheet>
    </>
  )
}
