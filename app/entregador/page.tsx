'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { formatKm } from '@/lib/geo'
import { useApp } from '@/lib/store'
import type { IncidentType } from '@/lib/types'
import { RouteMap } from '@/components/sm/shared'
import { Badge, EmptyState, Field, Icon, PageTitle, SectionHeader, Segmented, Sheet, btnPrimary, btnSmall, card, inputCls, mutedText, statusTone, toast } from '@/components/sm/ui'

const TYPES: IncidentType[] = ['Atraso no trânsito', 'Problema mecânico', 'Acidente', 'Cliente ausente', 'Endereço não localizado', 'Produto avariado']

export default function EntregadorPage() {
  const session = useApp((s) => s.session)!
  const drivers = useApp((s) => s.drivers)
  const orders = useApp((s) => s.orders)
  const routes = useApp((s) => s.routes)
  const incidents = useApp((s) => s.incidents)
  const startRoute = useApp((s) => s.startRoute)
  const completeStop = useApp((s) => s.completeStop)
  const reportIncident = useApp((s) => s.reportIncident)
  const setDriverStatus = useApp((s) => s.setDriverStatus)
  const tick = useApp((s) => s.tick)
  const sendLocation = useApp((s) => s.sendLocation)
  const [reportFor, setReportFor] = useState<string | null>(null)
  const [gpsOn, setGpsOn] = useState(false)
  const [deliverFor, setDeliverFor] = useState<string | null>(null)
  const [proofCode, setProofCode] = useState('')
  const [payment, setPayment] = useState<'Pago' | 'Na entrega' | 'Pendente'>('Pago')
  const [paymentMethod, setPaymentMethod] = useState('Pix')
  const [type, setType] = useState<IncidentType>('Atraso no trânsito')
  const [note, setNote] = useState('')

  const driver = drivers.find((d) => d.id === session.driverId)
  const route = routes.find((r) => r.driverId === session.driverId && r.status !== 'Concluída')
  const stops = route ? route.orderIds.map((id) => orders.find((o) => o.id === id)!).filter(Boolean) : []
  const next = stops.find((o) => o.status === 'Em rota' || o.status === 'Com ocorrência')
  const done = stops.filter((o) => o.status === 'Entregue').length

  useEffect(() => {
    if (route?.status !== 'Em rota') return
    const t = setInterval(tick, 3000)
    return () => clearInterval(t)
  }, [route?.status, tick])

  useEffect(() => {
    if (!gpsOn || !('geolocation' in navigator)) return
    const watchId = navigator.geolocation.watchPosition(
      (pos) => sendLocation(pos.coords.latitude, pos.coords.longitude, pos.coords.accuracy),
      () => toast('Não consegui acessar o GPS do celular'),
      { enableHighAccuracy: true, maximumAge: 10000 },
    )
    return () => navigator.geolocation.clearWatch(watchId)
  }, [gpsOn, sendLocation])

  if (!driver) return <EmptyState icon="person_off" title="Perfil de entregador não encontrado" />

  const submitReport = () => {
    if (!reportFor) return
    reportIncident(reportFor, driver.id, type, note.trim() || type)
    toast('Ocorrência enviada à central')
    setReportFor(null)
    setNote('')
  }

  return (
    <>
      <PageTitle
        title={route ? 'Rota do dia' : 'Sem rota atribuída'}
        subtitle={route ? `${route.id} • ${done}/${stops.length} entregas • ${formatKm(route.distanceKm)}` : 'Aguarde a central despachar uma rota'}
      />

      <div className={cn(card, 'p-gutter-md flex items-center justify-between gap-gutter-md')}>
        <div className="flex flex-col">
          <span className="font-label text-label-lg text-on-surface dark:text-on-secondary">Compartilhar GPS</span>
          <span className={mutedText}>
            {gpsOn ? 'A central vê sua posição no mapa' : 'Ative para a central acompanhar você'}
          </span>
        </div>
        <button
          type="button"
          aria-pressed={gpsOn}
          onClick={() => setGpsOn((v) => !v)}
          className={cn(btnSmall, 'py-gutter-sm', gpsOn ? 'bg-success-container text-on-success-container' : 'border border-border')}
        >
          <Icon name="my_location" className="text-[16px]" />
          {gpsOn ? 'GPS ligado' : 'Ligar GPS'}
        </button>
      </div>

      <div className={cn(card, 'p-gutter-md flex flex-col gap-gutter-sm')}>
        <span className="font-label text-label-lg text-on-surface dark:text-on-secondary">Meu status</span>
        <Segmented
          label="Meu status"
          value={driver.status === 'Em rota' ? 'Disponível' : driver.status}
          onChange={(s) => {
            if (driver.status === 'Em rota') return toast('Finalize a rota antes de alterar o status')
            setDriverStatus(driver.id, s)
            toast(`Status: ${s}`)
          }}
          options={[
            { value: 'Disponível', label: driver.status === 'Em rota' ? 'Em rota' : 'Disponível' },
            { value: 'Pausado', label: 'Pausa' },
            { value: 'Offline', label: 'Offline' },
          ]}
        />
      </div>

      {!route ? (
        <EmptyState icon="route" title="Nenhuma rota no momento" text="Você receberá uma notificação assim que uma rota for atribuída." />
      ) : (
        <div className="grid lg:grid-cols-2 gap-gutter-lg lg:gap-gutter-xl">
          <section className="flex flex-col gap-gutter-md">
            <RouteMap routes={[route]} orders={orders} drivers={drivers} selectedDriverId={driver.id} className="aspect-[9/5]" />
            {route.status === 'Planejada' ? (
              <button
                type="button"
                className={cn(btnPrimary, 'w-full')}
                onClick={() => {
                  startRoute(route.id)
                  toast('Rota iniciada. Boa entrega!')
                }}
              >
                <Icon name="play_arrow" className="text-[18px]" />
                Iniciar rota
              </button>
            ) : (
              next && (
                <div className="p-gutter-md rounded-lg bg-secondary text-on-secondary dark:bg-primary-dark flex flex-col gap-gutter-sm">
                  <span className="font-label text-label-sm uppercase tracking-wider opacity-80">Próxima parada</span>
                  <span className="font-headline text-headline-md">{next.customer}</span>
                  <span className="font-body text-body-sm opacity-85">
                    {next.address} — {next.neighborhood} • {next.window}
                  </span>
                  <div className="flex gap-gutter-sm pt-gutter-xs">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${next.address}, ${next.neighborhood}, Fortaleza`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className={cn(btnSmall, 'flex-1 bg-primary text-on-primary py-gutter-sm')}
                    >
                      <Icon name="navigation" className="text-[16px]" />
                      Navegar
                    </a>
                    <a href={`tel:${next.customerPhone.replace(/\D/g, '')}`} className={cn(btnSmall, 'flex-1 bg-on-secondary/15 py-gutter-sm')}>
                      <Icon name="call" className="text-[16px]" />
                      Ligar
                    </a>
                  </div>
                </div>
              )
            )}
          </section>

          <section className="flex flex-col gap-gutter-md">
            <SectionHeader title="Paradas" />
            <ol className="flex flex-col gap-gutter-sm">
              {stops.map((o, i) => {
                const inc = incidents.find((x) => x.orderId === o.id && x.status === 'Aberta')
                return (
                  <li key={o.id} className={cn(card, 'p-gutter-md flex flex-col gap-gutter-sm', next?.id === o.id && 'border-primary-dark')}>
                    <div className="flex items-start gap-gutter-sm">
                      <span
                        className={cn(
                          'w-7 h-7 rounded-full flex items-center justify-center font-label text-label-sm shrink-0',
                          o.status === 'Entregue' ? 'bg-primary text-on-primary' : 'bg-secondary text-on-secondary dark:bg-primary-dark',
                        )}
                      >
                        {o.status === 'Entregue' ? <Icon name="check" className="text-[16px]" /> : i + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-title text-title-md text-on-surface dark:text-on-secondary truncate">{o.customer}</p>
                        <p className={cn(mutedText, 'truncate')}>
                          {o.neighborhood} • {o.window} • {o.productType}
                        </p>
                      </div>
                      <Badge tone={statusTone[o.status]}>{o.status}</Badge>
                    </div>
                    {inc && <p className="font-body text-body-sm text-danger">Aguardando central: {inc.type}</p>}
                    {route.status === 'Em rota' && o.status === 'Em rota' && (
                      <div className="flex gap-gutter-sm">
                        <button
                          type="button"
                          className={cn(btnSmall, 'flex-1 bg-primary-dark text-on-primary-dark py-gutter-sm')}
                          onClick={() => setDeliverFor(o.id)}
                        >
                          <Icon name="task_alt" className="text-[16px]" />
                          Entregue
                        </button>
                        <button
                          type="button"
                          className={cn(btnSmall, 'bg-danger-container text-on-danger-container py-gutter-sm')}
                          onClick={() => setReportFor(o.id)}
                        >
                          <Icon name="report" className="text-[16px]" />
                          Ocorrência
                        </button>
                      </div>
                    )}
                  </li>
                )
              })}
            </ol>
          </section>
        </div>
      )}

      <Sheet open={!!deliverFor} onClose={() => setDeliverFor(null)} title="Confirmar entrega">
        <Field label="Código do cliente (prova de entrega)">
          <input
            value={proofCode}
            onChange={(e) => setProofCode(e.target.value)}
            className={inputCls}
            placeholder="Ex.: 1234"
            inputMode="numeric"
          />
        </Field>
        <Field label="Pagamento">
          <Segmented
            label="Pagamento"
            value={payment}
            onChange={(v) => setPayment(v as typeof payment)}
            options={[
              { value: 'Pago', label: 'Pago' },
              { value: 'Na entrega', label: 'Na entrega' },
              { value: 'Pendente', label: 'Pendente' },
            ]}
          />
        </Field>
        <Field label="Forma de pagamento">
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className={inputCls}>
            {['Pix', 'Cartão', 'Dinheiro', 'Boleto'].map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </Field>
        <button
          type="button"
          className={cn(btnPrimary, 'w-full')}
          onClick={() => {
            if (!deliverFor) return
            completeStop(deliverFor, {
              proofCode: proofCode.trim() || undefined,
              paymentStatus: payment,
              paymentMethod,
            })
            toast(`Entrega ${deliverFor} confirmada`)
            setDeliverFor(null)
            setProofCode('')
          }}
        >
          <Icon name="task_alt" className="text-[18px]" />
          Confirmar entrega
        </button>
      </Sheet>

      <Sheet open={!!reportFor} onClose={() => setReportFor(null)} title="Reportar ocorrência">
        <div className="grid grid-cols-2 gap-gutter-sm">
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => setType(t)}
              className={cn(
                'p-gutter-sm rounded-md border font-label text-label-sm text-left transition-colors duration-state-change',
                type === t
                  ? 'border-danger bg-danger-container text-on-danger-container'
                  : 'border-border text-on-surface dark:text-on-secondary dark:border-on-surface-variant',
              )}
            >
              {t}
            </button>
          ))}
        </div>
        <Field label="Detalhes">
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} placeholder="Descreva o que aconteceu" />
        </Field>
        <button type="button" onClick={submitReport} className={cn(btnPrimary, 'w-full')}>
          <Icon name="send" className="text-[18px]" />
          Enviar à central
        </button>
      </Sheet>
    </>
  )
}
