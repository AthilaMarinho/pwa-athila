'use client'

import { useMemo, useState } from 'react'
import { cn } from '@/lib/utils'
import { useApp } from '@/lib/store'
import type { OrderStatus } from '@/lib/types'
import { OrderCard, OrderDetail, OrderForm } from '@/components/sm/shared'
import { Chip, EmptyState, Icon, PageTitle, Sheet, btnPrimary, btnSmall, inputCls, toast } from '@/components/sm/ui'

const FILTERS: ('Todos' | OrderStatus)[] = ['Todos', 'Pendente', 'Pronto para envio', 'Em rota', 'Com ocorrência', 'Entregue', 'Cancelado']

export default function PedidosPage() {
  const orders = useApp((s) => s.orders)
  const drivers = useApp((s) => s.drivers)
  const setOrderStatus = useApp((s) => s.setOrderStatus)
  const hydrate = useApp((s) => s.hydrate)
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('Todos')
  const [q, setQ] = useState('')
  const [creating, setCreating] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const open = orders.find((o) => o.id === openId)

  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return orders.filter(
      (o) =>
        (filter === 'Todos' || o.status === filter) &&
        (!t || [o.id, o.customer, o.neighborhood, o.address].some((v) => v.toLowerCase().includes(t))),
    )
  }, [orders, filter, q])

  return (
    <>
      <PageTitle
        title="Pedidos"
        subtitle={`${orders.length} pedidos no total`}
        action={
          <div className="flex gap-gutter-sm">
            <label className={cn(btnSmall, 'border border-border py-gutter-sm cursor-pointer')}>
              <Icon name="upload_file" className="text-[16px]" />
              <span className="hidden sm:inline">Importar CSV</span>
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  const csv = await file.text()
                  const res = await fetch('/api/orders/import', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ csv }),
                  })
                  const data = await res.json().catch(() => null)
                  if (res.ok && data) {
                    toast(`${data.created.length} pedidos importados${data.errors.length ? `, ${data.errors.length} linhas com erro` : ''}`)
                    void hydrate(true)
                  } else toast(data?.error ?? 'Falha ao importar o CSV')
                }}
              />
            </label>
            <a href="/api/orders/export" className={cn(btnSmall, 'border border-border py-gutter-sm')}>
              <Icon name="download" className="text-[16px]" />
              <span className="hidden sm:inline">Exportar</span>
            </a>
            <button type="button" className={btnPrimary} onClick={() => setCreating(true)}>
              <Icon name="add" className="text-[18px]" />
              <span className="hidden sm:inline">Novo pedido</span>
            </button>
          </div>
        }
      />

      <div className="relative">
        <Icon name="search" className="absolute left-gutter-md top-1/2 -translate-y-1/2 text-neutral-40" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por código, cliente ou bairro"
          aria-label="Buscar pedidos"
          className={cn(inputCls, 'pl-10 py-gutter-md')}
        />
      </div>

      <div className="flex gap-gutter-sm overflow-x-auto -mx-page-margin px-page-margin pb-1 lg:flex-wrap lg:overflow-visible">
        {FILTERS.map((f) => (
          <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
            {f} ({f === 'Todos' ? orders.length : orders.filter((o) => o.status === f).length})
          </Chip>
        ))}
      </div>

      {list.length === 0 ? (
        <EmptyState icon="inventory_2" title="Nenhum pedido encontrado" text="Ajuste os filtros ou cadastre um novo pedido." />
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
          {list.map((o) => (
            <OrderCard key={o.id} order={o} onClick={() => setOpenId(o.id)} />
          ))}
        </div>
      )}

      <Sheet open={creating} onClose={() => setCreating(false)} title="Novo pedido" wide>
        <OrderForm
          onDone={(id) => {
            setCreating(false)
            toast(`${id} cadastrado`)
          }}
        />
      </Sheet>

      <Sheet open={!!open} onClose={() => setOpenId(null)} title={open ? `${open.id} • ${open.customer}` : ''}>
        {open && (
          <>
            <OrderDetail order={open} drivers={drivers} />
            <div className="flex flex-wrap gap-gutter-sm">
              {open.status === 'Pendente' && (
                <button
                  type="button"
                  className={cn(btnSmall, 'bg-primary-dark text-on-primary-dark')}
                  onClick={() => {
                    setOrderStatus(open.id, 'Pronto para envio')
                    toast('Pedido separado e pronto para envio')
                  }}
                >
                  <Icon name="inventory" className="text-[16px]" />
                  Marcar como pronto
                </button>
              )}
              {open.status === 'Em rota' && (
                <button
                  type="button"
                  className={cn(btnSmall, 'bg-primary-dark text-on-primary-dark')}
                  onClick={() => {
                    useApp.getState().completeStop(open.id)
                    toast('Entrega confirmada')
                  }}
                >
                  <Icon name="task_alt" className="text-[16px]" />
                  Confirmar entrega
                </button>
              )}
              {(open.status === 'Pendente' || open.status === 'Pronto para envio') && !open.routeId && (
                <button
                  type="button"
                  className={cn(btnSmall, 'bg-danger-container text-on-danger-container')}
                  onClick={() => {
                    setOrderStatus(open.id, 'Cancelado')
                    toast('Pedido cancelado')
                  }}
                >
                  <Icon name="block" className="text-[16px]" />
                  Cancelar pedido
                </button>
              )}
              <a href={`tel:${open.customerPhone.replace(/\D/g, '')}`} className={cn(btnSmall, 'border border-border text-on-surface dark:text-on-secondary')}>
                <Icon name="call" className="text-[16px]" />
                Ligar para cliente
              </a>
            </div>
          </>
        )}
      </Sheet>
    </>
  )
}
