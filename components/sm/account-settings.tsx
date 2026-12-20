'use client'

import { useState, type FormEvent } from 'react'
import { cn } from '@/lib/utils'
import { apiResult } from '@/lib/api-client'
import { useApp } from '@/lib/store'
import { Field, Icon, btnPrimary, btnSmall, card, inputCls, mutedText, toast } from './ui'

function urlBase64ToUint8Array(base64: string) {
  const padding = '='.repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)))
}

export function PushButton() {
  const [busy, setBusy] = useState(false)
  const enable = async () => {
    setBusy(true)
    try {
      const { data } = await apiResult<{ publicKey: string | null }>('/api/push/subscribe')
      if (!data?.publicKey) return toast('Notificações push ainda não configuradas no servidor')
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') return toast('Permissão de notificação negada')
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(data.publicKey),
      })
      const res = await apiResult('/api/push/subscribe', {
        method: 'POST',
        body: JSON.stringify(subscription.toJSON()),
      })
      toast(res.ok ? 'Notificações ativadas neste aparelho' : 'Falha ao ativar notificações')
    } catch {
      toast('Este aparelho não suporta notificações push')
    } finally {
      setBusy(false)
    }
  }
  return (
    <button type="button" disabled={busy} onClick={enable} className={cn(btnSmall, 'border border-border py-gutter-sm disabled:opacity-50')}>
      <Icon name="notifications_active" className="text-[16px]" />
      {busy ? 'Ativando…' : 'Ativar notificações'}
    </button>
  )
}

export function AccountSettings({ showPixKey = false }: { showPixKey?: boolean }) {
  const session = useApp((s) => s.session)
  const companies = useApp((s) => s.companies)
  const hydrate = useApp((s) => s.hydrate)
  const company = companies.find((c) => c.id === session?.companyId)
  const [busy, setBusy] = useState(false)

  const saveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    const res = await apiResult('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({
        name: String(f.get('name') ?? ''),
        phone: String(f.get('phone') ?? ''),
        ...(showPixKey ? { pixKey: String(f.get('pixKey') ?? '') } : {}),
      }),
    })
    setBusy(false)
    if (!res.ok) return toast(res.error ?? 'Falha ao salvar')
    toast('Perfil atualizado')
    void hydrate(true)
  }

  const savePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setBusy(true)
    const res = await apiResult('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({
        current: String(f.get('current') ?? ''),
        next: String(f.get('next') ?? ''),
      }),
    })
    setBusy(false)
    if (!res.ok) return toast(res.error ?? 'Falha ao trocar a senha')
    toast('Senha atualizada')
    e.currentTarget.reset()
  }

  return (
    <div className="grid lg:grid-cols-2 gap-gutter-md">
      <form onSubmit={saveProfile} className={cn(card, 'p-gutter-md flex flex-col gap-gutter-md')}>
        <span className="font-title text-title-md">Meus dados</span>
        <Field label="Nome">
          <input name="name" defaultValue={session?.name ?? ''} className={inputCls} autoComplete="name" />
        </Field>
        <Field label="Telefone">
          <input name="phone" className={inputCls} placeholder="(85) 99999-0000" autoComplete="tel" />
        </Field>
        {showPixKey && (
          <Field label="Chave Pix da empresa" hint="Usada para gerar o QR Code de pagamento dos pedidos">
            <input name="pixKey" defaultValue={company?.pixKey ?? ''} className={inputCls} placeholder="e-mail, telefone, CPF/CNPJ ou chave aleatória" />
          </Field>
        )}
        <button type="submit" disabled={busy} className={cn(btnPrimary, 'disabled:opacity-50')}>
          Salvar dados
        </button>
        <PushButton />
      </form>

      <form onSubmit={savePassword} className={cn(card, 'p-gutter-md flex flex-col gap-gutter-md')}>
        <span className="font-title text-title-md">Trocar senha</span>
        <Field label="Senha atual">
          <input name="current" type="password" required autoComplete="current-password" className={inputCls} />
        </Field>
        <Field label="Nova senha" hint="Mínimo de 8 caracteres">
          <input name="next" type="password" required minLength={8} autoComplete="new-password" className={inputCls} />
        </Field>
        <button type="submit" disabled={busy} className={cn(btnPrimary, 'disabled:opacity-50')}>
          Atualizar senha
        </button>
        <p className={mutedText}>Conta: {session?.email}</p>
      </form>
    </div>
  )
}
