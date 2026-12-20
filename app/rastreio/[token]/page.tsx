'use client'

import { use, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'

const LeafletMap = dynamic(() => import('@/components/sm/leaflet-map'), { ssr: false })

interface Tracking {
  id: string
  customer: string
  neighborhood: string
  status: string
  window: string
  companyName: string
  driverName?: string
  driverLat?: number
  driverLng?: number
  lat?: number
  lng?: number
  deliveredAt?: string
}

const STEPS = ['Pendente', 'Pronto para envio', 'Em rota', 'Entregue']

export default function RastreioPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [data, setData] = useState<Tracking | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const load = async () => {
      const response = await fetch(`/api/tracking/${token}`)
      const json = await response.json().catch(() => null)
      if (!active) return
      if (!response.ok) setError(json?.error ?? 'Pedido não encontrado.')
      else setData(json)
    }
    void load()
    const timer = setInterval(load, 15000)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [token])

  const stepIndex = data ? Math.max(0, STEPS.indexOf(data.status === 'Com ocorrência' ? 'Em rota' : data.status)) : 0

  return (
    <main className="min-h-dvh flex flex-col items-center p-page-margin py-gutter-xl gap-gutter-lg">
      <div className="w-full max-w-md flex flex-col gap-gutter-lg">
        <header className="flex flex-col items-center gap-gutter-sm text-center">
          <div className="w-14 h-14 rounded-lg bg-secondary text-on-secondary flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]">local_shipping</span>
          </div>
          <h1 className="font-headline text-headline-lg">Acompanhe sua entrega</h1>
          {data && <p className="opacity-70">{data.companyName} • Pedido {data.id}</p>}
        </header>

        {error && (
          <p role="alert" className="p-gutter-md rounded-md bg-danger-container text-on-danger-container text-center">
            {error}
          </p>
        )}
        {!data && !error && <p className="text-center opacity-70">Carregando…</p>}

        {data && (
          <>
            <section className="rounded-lg border border-border bg-surface dark:bg-on-background p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <span className="font-title text-title-md">{data.customer}</span>
                <span className="font-label text-label-lg text-primary-dark dark:text-primary">{data.status}</span>
              </div>
              <div className="flex items-center gap-1" aria-label={`Etapa ${stepIndex + 1} de ${STEPS.length}`}>
                {STEPS.map((step, i) => (
                  <div key={step} className="flex-1 flex flex-col gap-1">
                    <div className={`h-1.5 rounded-full ${i <= stepIndex ? 'bg-primary' : 'bg-surface-container'}`} />
                    <span className="text-[10px] leading-tight opacity-70">{step}</span>
                  </div>
                ))}
              </div>
              <p className="text-body-sm opacity-80">
                {data.neighborhood} • Janela {data.window}
                {data.driverName ? ` • Entregador: ${data.driverName}` : ''}
              </p>
              {data.deliveredAt && (
                <p className="text-body-sm text-primary-dark dark:text-primary">
                  Entregue em {new Date(data.deliveredAt).toLocaleString('pt-BR')}
                </p>
              )}
            </section>

            {(data.lat != null || data.driverLat != null) && (
              <div className="relative isolate z-0 w-full aspect-[9/6] rounded-lg overflow-hidden border border-border">
                <LeafletMap
                  routes={[]}
                  orders={[
                    {
                      id: data.id,
                      customer: data.customer,
                      customerPhone: '',
                      address: '',
                      neighborhood: data.neighborhood,
                      status: data.status as never,
                      priority: 'Normal',
                      productType: 'Comum',
                      weight: 0,
                      value: 0,
                      window: data.window,
                      companyId: '',
                      companyName: data.companyName,
                      createdAt: '',
                      lat: data.lat,
                      lng: data.lng,
                    },
                  ]}
                  drivers={
                    data.driverLat != null
                      ? [
                          {
                            id: 0,
                            name: data.driverName ?? 'Entregador',
                            initials: 'EN',
                            email: '',
                            phone: '',
                            vehicle: 'Motocicleta',
                            plate: '',
                            capacity: 0,
                            status: 'Em rota',
                            employmentType: 'autonomous',
                            cnhVerified: true,
                            location: '',
                            rating: 5,
                            lat: data.driverLat,
                            lng: data.driverLng,
                          },
                        ]
                      : []
                  }
                  highlightOrderIds={[data.id]}
                />
              </div>
            )}
            <p className="text-center text-body-sm opacity-60">Atualiza automaticamente a cada 15 segundos.</p>
          </>
        )}
      </div>
    </main>
  )
}
