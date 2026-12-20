'use client'

import { AccountSettings } from '@/components/sm/account-settings'
import { useApp } from '@/lib/store'
import { ProfilePanel } from '@/components/sm/profile-panel'
import { Badge, PageTitle } from '@/components/sm/ui'

export default function PerfilEntregadorPage() {
  const session = useApp((s) => s.session)!
  const driver = useApp((s) => s.drivers.find((d) => d.id === s.session?.driverId))

  return (
    <>
      <PageTitle title="Meu perfil" subtitle={session.email} />
      <ProfilePanel
        rows={[
          ['Nome', driver?.name ?? session.name],
          ['Telefone', driver?.phone ?? '—'],
          ['Veículo', driver ? `${driver.vehicle} • ${driver.plate}` : '—'],
          ['Capacidade', driver ? `${driver.capacity} kg` : '—'],
          ['Vínculo', driver?.employmentType === 'company' ? 'Empresa' : 'Autônomo'],
          ['Avaliação', driver ? `${driver.rating.toFixed(1)} ★` : '—'],
          ['CNH', <Badge key="cnh" tone={driver?.cnhVerified ? 'success' : 'warning'}>{driver?.cnhVerified ? 'Verificada' : 'Pendente'}</Badge>],
        ]}
      />
      <AccountSettings />
    </>
  )
}
