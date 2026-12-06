'use client'

import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useApp } from '@/lib/store'
import { OrderForm } from '@/components/sm/shared'
import { PageTitle, card, toast } from '@/components/sm/ui'

export default function NovoPedidoPage() {
  const session = useApp((s) => s.session)!
  const router = useRouter()
  return (
    <>
      <PageTitle title="Enviar pedido" subtitle="O pedido entra na fila da central para roteirização" />
      <section className={cn(card, 'p-gutter-lg max-w-3xl w-full')}>
        <OrderForm
          companyId={session.companyId}
          onDone={(id) => {
            toast(`${id} enviado para a central`)
            router.push('/empresa')
          }}
        />
      </section>
    </>
  )
}
