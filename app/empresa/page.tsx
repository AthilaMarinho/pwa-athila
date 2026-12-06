'use client'

import Link from 'next/link'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { formatBRL } from '@/lib/geo'
import { useApp } from '@/lib/store'
import { OrderCard, OrderDetail } from '@/components/sm/shared'
import { Chip, EmptyState, Icon, PageTitle, Sheet, btnPrimary, card, mutedText } from '@/components/sm/ui'

const STEPS = ['Pendente', 'Pronto para envio', 'Em rota', 'Entregue'] as const

export default function EmpresaPage() {
  const session = useApp((s) => s.session)!
  const allOrders = useApp((s) => s.orders)
  const drivers = useApp((s) => s.drivers)
  const [filter, setFilter] = useState<'Ativos' | 'Entregues' | 'Todos'>('Ativos')
  const [openId, setOpenId] = useState<string | null>(null)

  const orders = allOrders.filter((o) => o.companyId === session.companyId)
  const list = orders.filter((o) =>
    filter === 'Todos' ? true : filter === 'Entregues' ? o.status === 'Entregue' : !['Entregue', 'Cancelado'].includes(o.status),
  )
  const open = orders.find((o) => o.id === openId)
  const stepIdx = open ? STEPS.indexOf(open.status as (typeof STEPS)[number]) : -1

  return (
    <>
      <PageTitle
        title="Meus pedidos"
        subtitle="Acompanhe as entregas da sua loja"
        action={
          <Link href="/empresa/novo" className={btnPrimary}>
            <Icon name="add" className="text-[18px]" />
            <span className="hidden sm:inline">Enviar pedido</span>
          </Link>
        }
      />

      <section className="grid grid-cols-3 gap-gutter-md">
        {[
          ['Ativos', orders.filter((o) => !['Entregue', 'Cancelado'].includes(o.status)).length],
          ['Entregues', orders.filter((o) => o.status === 'Entregue').length],
          ['Volume', formatBRL(orders.reduce((s, o) => s + o.value, 0))],
        ].map(([k, v]) => (
          <div key={k} className={cn(card, 'p-gutter-md flex flex-col gap-gutter-xs')}>
            <span className={mutedText}>{k}</span>
            <span className="font-display text-headline-md text-on-surface dark:text-on-secondary tabular-nums truncate">{v}</span>
          </div>
        ))}
      </section>

      <div className="flex gap-gutter-sm">
        {(['Ativos', 'Entregues', 'Todos'] as const).map((f) => (
          <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
            {f}
          </Chip>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState icon="inventory_2" title="Nenhum pedido aqui" text="Envie um novo pedido para a central de entregas." />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
          {list.map((o) => (
            <OrderCard key={o.id} order={o} onClick={() => setOpenId(o.id)} />
          ))}
        </div>
      )}

      <Sheet open={!!open} onClose={() => setOpenId(null)} title={open ? `${open.id} • ${open.customer}` : ''}>
        {open && (
          <>
            {stepIdx >= 0 && (
              <ol className="flex items-center gap-gutter-xs" aria-label="Progresso do pedido">
                {STEPS.map((s, i) => (
                  <li key={s} className="flex-1 flex flex-col gap-gutter-xs">
                    <div className={cn('h-1.5 rounded-full', i <= stepIdx ? 'bg-primary' : 'bg-surface-container dark:bg-secondary')} />
                    <span className={cn('font-label text-label-sm', i <= stepIdx ? 'text-on-surface dark:text-on-secondary' : 'text-neutral-40')}>{s}</span>
                  </li>
                ))}
              </ol>
            )}
            <OrderDetail order={open} drivers={drivers} />
          </>
        )}
      </Sheet>
    </>
  )
}
