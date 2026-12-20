'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { formatBRL } from '@/lib/geo'
import { Icon, PageTitle, SectionHeader, card, mutedText } from '@/components/sm/ui'

interface Reports {
  totalOrders: number
  delivered: number
  openIncidents: number
  totalIncidents: number
  revenue: number
  paid: number
  byDay: { day: string; count: number }[]
  byDriver: { name: string; delivered: number; incidents: number }[]
  byStatus: { status: string; count: number }[]
}

export default function RelatoriosPage() {
  const [data, setData] = useState<Reports | null>(null)

  useEffect(() => {
    void fetch('/api/reports')
      .then((r) => r.json())
      .then(setData)
      .catch(() => {})
  }, [])

  if (!data) return <p className={mutedText}>Carregando relatórios…</p>
  const maxDay = Math.max(1, ...data.byDay.map((d) => d.count))
  const kpis = [
    { icon: 'shopping_bag', label: 'Pedidos', value: String(data.totalOrders) },
    { icon: 'task_alt', label: 'Entregues', value: String(data.delivered) },
    { icon: 'payments', label: 'Faturamento entregue', value: formatBRL(data.revenue) },
    { icon: 'account_balance_wallet', label: 'Recebido (pago)', value: formatBRL(data.paid) },
    { icon: 'report', label: 'Ocorrências abertas', value: String(data.openIncidents) },
    {
      icon: 'percent',
      label: 'Taxa de entrega',
      value: data.totalOrders ? `${Math.round((data.delivered / data.totalOrders) * 100)}%` : '—',
    },
  ]

  return (
    <>
      <PageTitle title="Relatórios" subtitle="Desempenho da operação" />
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-gutter-md">
        {kpis.map((kpi) => (
          <section key={kpi.label} className={cn(card, 'p-gutter-md flex flex-col gap-gutter-xs')}>
            <Icon name={kpi.icon} className="text-primary-dark dark:text-primary" />
            <span className="font-headline text-headline-md">{kpi.value}</span>
            <span className={mutedText}>{kpi.label}</span>
          </section>
        ))}
      </div>

      <section className="flex flex-col gap-gutter-sm">
        <SectionHeader title="Entregas por dia" />
        <div className={cn(card, 'p-gutter-md flex items-end gap-gutter-sm h-40')}>
          {data.byDay.length === 0 && <p className={mutedText}>Nenhuma entrega registrada ainda.</p>}
          {data.byDay.map((d) => (
            <div key={d.day} className="flex-1 flex flex-col items-center gap-1 min-w-0">
              <span className="font-label text-label-sm">{d.count}</span>
              <div
                className="w-full rounded-t-md bg-primary"
                style={{ height: `${Math.max(6, (d.count / maxDay) * 100)}px` }}
              />
              <span className="text-[10px] opacity-60 truncate w-full text-center">
                {d.day.slice(8)}/{d.day.slice(5, 7)}
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid lg:grid-cols-2 gap-gutter-md">
        <section className="flex flex-col gap-gutter-sm">
          <SectionHeader title="Por entregador" />
          <div className={cn(card, 'divide-y divide-border dark:divide-on-surface-variant')}>
            {data.byDriver.map((driver) => (
              <div key={driver.name} className="p-gutter-md flex items-center justify-between gap-gutter-md">
                <span className="font-title text-title-md truncate">{driver.name}</span>
                <span className={mutedText}>
                  {driver.delivered} entregas • {driver.incidents} ocorrências
                </span>
              </div>
            ))}
          </div>
        </section>
        <section className="flex flex-col gap-gutter-sm">
          <SectionHeader title="Pedidos por status" />
          <div className={cn(card, 'divide-y divide-border dark:divide-on-surface-variant')}>
            {data.byStatus.map((row) => (
              <div key={row.status} className="p-gutter-md flex items-center justify-between gap-gutter-md">
                <span className="font-title text-title-md">{row.status}</span>
                <span className="font-mono text-mono-sm">{row.count}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  )
}
