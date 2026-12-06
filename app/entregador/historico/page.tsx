'use client'

import { cn } from '@/lib/utils'
import { formatBRL } from '@/lib/geo'
import { useApp } from '@/lib/store'
import { OrderCard } from '@/components/sm/shared'
import { EmptyState, PageTitle, SectionHeader, card, mutedText } from '@/components/sm/ui'

export default function HistoricoPage() {
  const session = useApp((s) => s.session)!
  const orders = useApp((s) => s.orders)
  const incidents = useApp((s) => s.incidents)

  const mine = orders.filter((o) => o.driverId === session.driverId && (o.status === 'Entregue' || o.status === 'Com ocorrência'))
  const delivered = mine.filter((o) => o.status === 'Entregue')
  const myIncidents = incidents.filter((i) => i.driverId === session.driverId)
  const earnings = delivered.length * 8 + delivered.reduce((s, o) => s + (o.weight > 10 ? 3 : 0), 0)

  return (
    <>
      <PageTitle title="Histórico" subtitle="Suas entregas e ocorrências" />
      <section className="grid grid-cols-3 gap-gutter-md">
        {[
          ['Entregas', String(delivered.length)],
          ['Ocorrências', String(myIncidents.length)],
          ['Ganhos est.', formatBRL(earnings)],
        ].map(([k, v]) => (
          <div key={k} className={cn(card, 'p-gutter-md flex flex-col gap-gutter-xs')}>
            <span className={mutedText}>{k}</span>
            <span className="font-display text-headline-md text-on-surface dark:text-on-secondary tabular-nums">{v}</span>
          </div>
        ))}
      </section>
      <SectionHeader title="Entregas do dia" />
      {mine.length === 0 ? (
        <EmptyState icon="history" title="Ainda sem entregas hoje" text="As entregas confirmadas aparecem aqui." />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
          {mine.map((o) => (
            <OrderCard key={o.id} order={o} />
          ))}
        </div>
      )}
    </>
  )
}
