'use client'

import { AccountSettings } from '@/components/sm/account-settings'
import { useApp } from '@/lib/store'
import { ProfilePanel } from '@/components/sm/profile-panel'
import { Icon, PageTitle, toast } from '@/components/sm/ui'

export default function PerfilEmpresaPage() {
  const session = useApp((s) => s.session)!
  const company = useApp((s) => s.companies.find((c) => c.id === s.session?.companyId))

  return (
    <>
      <PageTitle title="Minha empresa" subtitle={session.email} />
      <ProfilePanel
        rows={[
          ['Empresa', company?.name ?? '—'],
          ['CNPJ', <span key="cnpj" className="font-mono">{company?.cnpj ?? '—'}</span>],
          ['Segmento', company?.segment ?? '—'],
          ['Endereço', company?.address ?? '—'],
          ['Responsável', session.name],
        ]}
        extra={
          company && (
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(company.verificationCode).catch(() => {})
                toast('Código copiado')
              }}
              className="mt-gutter-sm p-gutter-md rounded-md bg-primary-container text-on-primary-container flex items-center justify-between gap-gutter-md"
            >
              <span className="flex flex-col text-left">
                <span className="font-label text-label-sm">Código para entregadores vinculados</span>
                <span className="font-mono text-title-md tracking-widest">{company.verificationCode}</span>
              </span>
              <Icon name="content_copy" />
            </button>
          )
        }
      />
      <AccountSettings showPixKey />
    </>
  )
}
