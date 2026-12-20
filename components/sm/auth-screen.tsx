'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { cn } from '@/lib/utils'
import { apiResult } from '@/lib/api-client'
import { ROLE_HOME, useApp, type RegisterPayload } from '@/lib/store'
import type { Role, Vehicle } from '@/lib/types'
import { InstallButton } from './pwa'
import { Field, Icon, Segmented, Sheet, btnPrimary, card, inputCls, mutedText, toast, useHydrated } from './ui'

const DEMOS: { email: string; role: Role; label: string; icon: string; desc: string }[] = [
  { email: 'admin@smartmarket.com', role: 'admin', label: 'Gestor', icon: 'admin_panel_settings', desc: 'Painel, rotas e equipe' },
  { email: 'entregador@smartmarket.com', role: 'delivery', label: 'Entregador', icon: 'two_wheeler', desc: 'Rota do dia e ocorrências' },
  { email: 'empresa@smartmarket.com', role: 'company', label: 'Empresa', icon: 'storefront', desc: 'Envio e acompanhamento' },
]

function IconInput({ icon, ...props }: { icon: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      <Icon name={icon} className="absolute left-gutter-md top-1/2 -translate-y-1/2 text-neutral-40 dark:text-primary-container" />
      <input {...props} className={cn(inputCls, 'pl-12 py-gutter-md')} />
    </div>
  )
}

export function AuthScreen() {
  const hydrated = useHydrated()
  const router = useRouter()
  const session = useApp((s) => s.session)
  const login = useApp((s) => s.login)
  const register = useApp((s) => s.register)
  const [mode, setMode] = useState<'login' | 'register' | 'verify' | 'forgot' | 'reset'>('login')
  const [code, setCode] = useState('')
  const [demoCode, setDemoCode] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const [resendIn, setResendIn] = useState(0)
  const [busy, setBusy] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [role, setRole] = useState<Role>('delivery')
  const [employment, setEmployment] = useState<'autonomous' | 'company'>('autonomous')
  const [vehicle, setVehicle] = useState<Vehicle>('Motocicleta')
  const [companyCode, setCompanyCode] = useState<string | null>(null)

  useEffect(() => {
    if (hydrated && session && !companyCode) router.replace(ROLE_HOME[session.role])
  }, [hydrated, session, router, companyCode])

  useEffect(() => {
    if (resendIn <= 0) return
    const t = setInterval(() => setResendIn((v) => Math.max(0, v - 1)), 1000)
    return () => clearInterval(t)
  }, [resendIn])

  const startVerification = (demo?: string) => {
    setMode('verify')
    setCode('')
    setDemoCode(demo ?? null)
    setResendIn(60)
    setNotice(
      demo
        ? 'Ambiente de demonstração: o envio de e-mail ainda não está conectado, então mostramos seu código aqui.'
        : `Enviamos um código de 6 dígitos para ${email}. Ele vale por 10 minutos.`,
    )
  }

  const onLogin = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const r = await login(email, password)
    setBusy(false)
    if (!r.ok) {
      if (r.needsVerification) {
        const res = await apiResult<{ demoCode?: string }>('/api/auth/resend-code', {
          method: 'POST',
          body: JSON.stringify({ email }),
        })
        startVerification(res.data?.demoCode)
        return
      }
      return setError(r.error)
    }
    toast('Bem-vindo de volta!')
  }

  const onVerify = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const res = await apiResult<{ session: { role: Role } }>('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    })
    setBusy(false)
    if (!res.ok) return setError(res.error ?? 'Código inválido.')
    toast('E-mail confirmado! Bem-vindo(a).')
    window.location.reload()
  }

  const onResend = async () => {
    setError('')
    const res = await apiResult<{ demoCode?: string }>('/api/auth/resend-code', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
    if (!res.ok) return setError(res.error ?? 'Não foi possível reenviar.')
    startVerification(res.data?.demoCode)
    toast('Novo código enviado')
  }

  const onForgot = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const res = await apiResult<{ demoCode?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
    setBusy(false)
    if (!res.ok) return setError(res.error ?? 'Não foi possível enviar o código.')
    setMode('reset')
    setCode('')
    setDemoCode(res.data?.demoCode ?? null)
    setNotice(
      res.data?.demoCode
        ? 'Ambiente de demonstração: mostramos seu código aqui.'
        : `Se ${email} tiver uma conta, enviamos um código de 6 dígitos.`,
    )
  }

  const onReset = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    const f = new FormData(e.currentTarget)
    const newPassword = String(f.get('newPassword') ?? '')
    if (newPassword.length < 8) return setError('A nova senha deve ter pelo menos 8 caracteres.')
    if (newPassword !== String(f.get('confirm') ?? '')) return setError('As senhas não coincidem.')
    setBusy(true)
    const res = await apiResult('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, code, password: newPassword }),
    })
    setBusy(false)
    if (!res.ok) return setError(res.error ?? 'Não foi possível redefinir a senha.')
    toast('Senha redefinida! Entre com a nova senha.')
    setMode('login')
    setPassword('')
    setNotice('')
    setDemoCode(null)
  }

  const pickDemo = async (demoEmail: string) => {
    setEmail(demoEmail)
    setPassword('123456')
    setError('')
    const r = await login(demoEmail, '123456')
    if (r.ok) toast('Entrando com perfil de demonstração')
  }

  const onRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    const f = new FormData(e.currentTarget)
    const get = (k: string) => String(f.get(k) ?? '').trim()
    if (get('password').length < 8) return setError('A senha deve ter pelo menos 8 caracteres.')
    if (get('password') !== get('confirm')) return setError('As senhas não coincidem.')
    const payload: RegisterPayload = {
      role,
      name: get('name'),
      email: get('email'),
      phone: get('phone'),
      password: get('password'),
      companyName: get('companyName'),
      cnpj: get('cnpj'),
      segment: get('segment'),
      companyAddress: get('companyAddress'),
      employmentType: employment,
      vehicle,
      plate: get('plate'),
      cnhNumber: get('cnh').replace(/\D/g, ''),
      companyCode: get('companyCode'),
      store: get('store'),
      invite: get('invite'),
    }
    if (role === 'delivery' && employment === 'autonomous' && payload.cnhNumber!.length !== 11) {
      return setError('Informe os 11 dígitos da CNH para verificação.')
    }
    setBusy(true)
    const r = await register(payload)
    setBusy(false)
    if (!r.ok) return setError(r.error)
    setEmail(payload.email)
    if (r.code) setCompanyCode(r.code)
    startVerification(r.demoCode)
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-2">
      <aside className="hidden lg:flex flex-col justify-between bg-secondary text-on-secondary p-gutter-xl">
        <div className="flex items-center gap-gutter-sm">
          <div className="w-10 h-10 rounded-md bg-primary text-on-primary flex items-center justify-center">
            <Icon name="local_shipping" />
          </div>
          <span className="font-title text-title-md">SmartMarket Delivery</span>
        </div>
        <div className="flex flex-col gap-gutter-lg max-w-md">
          <h2 className="font-display text-display-lg text-balance">Do caixa à porta do cliente, sem perder a janela.</h2>
          <p className="font-body text-body-md opacity-80 leading-relaxed">
            Roteirização com prioridade para refrigerados e congelados, acompanhamento ao vivo da equipe e tratamento de ocorrências em um só lugar.
          </p>
          <ul className="flex flex-col gap-gutter-sm font-body text-body-md">
            {['Rotas otimizadas por janela e prioridade', 'Monitoramento em tempo real', 'Portal para empresas parceiras'].map((t) => (
              <li key={t} className="flex items-center gap-gutter-sm">
                <Icon name="check_circle" className="text-primary" filled />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <InstallButton className="w-fit bg-primary text-on-primary" />
      </aside>

      <main className="flex flex-col items-center justify-center p-page-margin py-gutter-xl">
        <div className="w-full max-w-md flex flex-col gap-gutter-xl">
          <div className="flex flex-col items-center gap-gutter-sm text-center lg:hidden">
            <div className="w-14 h-14 rounded-lg bg-secondary text-on-secondary flex items-center justify-center shadow-md">
              <Icon name="local_shipping" className="text-[28px]" />
            </div>
            <h1 className="font-headline text-headline-lg text-on-background dark:text-on-secondary">SmartMarket Delivery</h1>
            <p className={mutedText}>Logística inteligente para supermercados</p>
          </div>

          <section className={cn(card, 'p-gutter-lg flex flex-col gap-gutter-lg')}>
            <Segmented
              label="Acesso"
              value={mode === 'register' ? 'register' : 'login'}
              onChange={(m) => {
                setMode(m)
                setError('')
                setNotice('')
              }}
              options={[
                { value: 'login', label: 'Entrar' },
                { value: 'register', label: 'Criar conta' },
              ]}
            />
            <h2 className="font-headline text-headline-md text-on-surface dark:text-on-secondary">
              {mode === 'login'
                ? 'Acesse sua conta'
                : mode === 'register'
                  ? 'Crie sua conta'
                  : mode === 'verify'
                    ? 'Confirme seu e-mail'
                    : mode === 'forgot'
                      ? 'Esqueci minha senha'
                      : 'Redefinir senha'}
            </h2>
            {notice && (mode === 'verify' || mode === 'reset') && (
              <p className="p-gutter-sm rounded-md bg-success-container text-on-success-container font-body text-body-sm">
                {notice}
                {demoCode && (
                  <>
                    {' '}
                    Seu código é <strong className="font-mono tracking-widest">{demoCode}</strong>.
                  </>
                )}
              </p>
            )}

            {error && (
              <p role="alert" className="p-gutter-sm rounded-md bg-danger-container text-on-danger-container font-body text-body-sm">
                {error}
              </p>
            )}

            {mode === 'verify' ? (
              <form onSubmit={onVerify} className="flex flex-col gap-gutter-md">
                <Field label="Código de 6 dígitos">
                  <input
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className={cn(inputCls, 'text-center font-mono text-title-lg tracking-[0.5em] py-gutter-md')}
                  />
                </Field>
                <button type="submit" disabled={busy || code.length !== 6} className={cn(btnPrimary, 'w-full disabled:opacity-50')}>
                  <Icon name="mark_email_read" className="text-[18px]" />
                  {busy ? 'Confirmando…' : 'Confirmar e-mail'}
                </button>
                <button
                  type="button"
                  disabled={resendIn > 0}
                  onClick={onResend}
                  className="font-label text-label-lg text-primary-dark dark:text-primary disabled:opacity-50"
                >
                  {resendIn > 0 ? `Reenviar código em ${resendIn}s` : 'Reenviar código'}
                </button>
              </form>
            ) : mode === 'forgot' ? (
              <form onSubmit={onForgot} className="flex flex-col gap-gutter-md">
                <p className={mutedText}>Informe o e-mail da conta e enviaremos um código para criar uma nova senha.</p>
                <Field label="E-mail">
                  <IconInput icon="mail" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" />
                </Field>
                <button type="submit" disabled={busy} className={cn(btnPrimary, 'w-full disabled:opacity-50')}>
                  {busy ? 'Enviando…' : 'Enviar código'}
                </button>
                <button type="button" onClick={() => setMode('login')} className="font-label text-label-lg text-primary-dark dark:text-primary">
                  Voltar para entrar
                </button>
              </form>
            ) : mode === 'reset' ? (
              <form onSubmit={onReset} className="flex flex-col gap-gutter-md">
                <Field label="Código de 6 dígitos">
                  <input
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className={cn(inputCls, 'text-center font-mono text-title-lg tracking-[0.5em] py-gutter-md')}
                  />
                </Field>
                <Field label="Nova senha" hint="Mínimo de 8 caracteres">
                  <input name="newPassword" type="password" required minLength={8} autoComplete="new-password" className={inputCls} />
                </Field>
                <Field label="Confirmar nova senha">
                  <input name="confirm" type="password" required autoComplete="new-password" className={inputCls} />
                </Field>
                <button type="submit" disabled={busy || code.length !== 6} className={cn(btnPrimary, 'w-full disabled:opacity-50')}>
                  {busy ? 'Salvando…' : 'Salvar nova senha'}
                </button>
              </form>
            ) : mode === 'login' ? (
              <form onSubmit={onLogin} className="flex flex-col gap-gutter-md">
                <Field label="E-mail">
                  <IconInput icon="mail" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" />
                </Field>
                <Field label="Senha">
                  <div className="relative">
                    <IconInput
                      icon="lock"
                      type={showPass ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute right-gutter-sm top-1/2 -translate-y-1/2 text-neutral-40 dark:text-primary-container p-1"
                    >
                      <Icon name={showPass ? 'visibility_off' : 'visibility'} />
                    </button>
                  </div>
                </Field>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot')
                    setError('')
                  }}
                  className="self-end font-label text-label-lg text-primary-dark dark:text-primary -mt-gutter-sm"
                >
                  Esqueci minha senha
                </button>
                <button type="submit" disabled={busy} className={cn(btnPrimary, 'w-full disabled:opacity-50')}>
                  {busy ? 'Entrando…' : 'Entrar'}
                  <Icon name="arrow_forward" className="text-[18px]" />
                </button>

                <div className="flex flex-col gap-gutter-sm pt-gutter-sm">
                  <span className="font-label text-label-sm text-on-surface-variant dark:text-primary-container uppercase tracking-wider">
                    Perfis de demonstração
                  </span>
                  <div className="grid grid-cols-3 gap-gutter-sm">
                    {DEMOS.map((d) => (
                      <button
                        key={d.email}
                        type="button"
                        onClick={() => pickDemo(d.email)}
                        className="flex flex-col items-center gap-gutter-xs p-gutter-sm rounded-md border border-border bg-surface-container-low hover:border-primary-dark transition-colors duration-state-change dark:bg-secondary dark:border-on-surface-variant"
                      >
                        <Icon name={d.icon} className="text-primary-dark dark:text-primary" />
                        <span className="font-label text-label-sm text-on-surface dark:text-on-secondary">{d.label}</span>
                        <span className="font-body text-[11px] leading-tight text-on-surface-variant dark:text-primary-container text-center hidden md:block">{d.desc}</span>
                      </button>
                    ))}
                  </div>
                  <p className={mutedText}>Senha padrão: 123456</p>
                </div>
              </form>
            ) : (
              <form onSubmit={onRegister} className="flex flex-col gap-gutter-md">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-lg text-on-surface dark:text-on-secondary">Tipo de conta</span>
                  <Segmented
                    label="Tipo de conta"
                    value={role}
                    onChange={setRole}
                    options={[
                      { value: 'delivery', label: 'Entregador' },
                      { value: 'company', label: 'Empresa' },
                      { value: 'admin', label: 'Gestor' },
                    ]}
                  />
                </div>
                <Field label={role === 'company' ? 'Nome do responsável' : 'Nome completo'}>
                  <input name="name" required minLength={3} className={inputCls} autoComplete="name" />
                </Field>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                  <Field label="E-mail">
                    <input name="email" type="email" required className={inputCls} autoComplete="email" />
                  </Field>
                  <Field label="Telefone">
                    <input name="phone" type="tel" required className={inputCls} placeholder="(85) 99999-0000" />
                  </Field>
                </div>

                {role === 'company' && (
                  <div className="flex flex-col gap-gutter-md p-gutter-md rounded-md bg-surface-container-low dark:bg-secondary border border-border dark:border-on-surface-variant">
                    <Field label="Razão social / nome fantasia">
                      <input name="companyName" required className={inputCls} />
                    </Field>
                    <div className="grid grid-cols-2 gap-gutter-md">
                      <Field label="CNPJ">
                        <input name="cnpj" required className={inputCls} placeholder="00.000.000/0000-00" />
                      </Field>
                      <Field label="Segmento">
                        <select name="segment" className={inputCls}>
                          <option>Supermercado</option>
                          <option>Hortifruti</option>
                          <option>Farmácia</option>
                          <option>Padaria</option>
                        </select>
                      </Field>
                    </div>
                    <Field label="Endereço da loja">
                      <input name="companyAddress" required className={inputCls} />
                    </Field>
                  </div>
                )}

                {role === 'delivery' && (
                  <div className="flex flex-col gap-gutter-md p-gutter-md rounded-md bg-surface-container-low dark:bg-secondary border border-border dark:border-on-surface-variant">
                    <Segmented
                      label="Vínculo"
                      value={employment}
                      onChange={setEmployment}
                      options={[
                        { value: 'autonomous', label: 'Autônomo' },
                        { value: 'company', label: 'Vinculado a empresa' },
                      ]}
                    />
                    <div className="grid grid-cols-2 gap-gutter-md">
                      <Field label="Veículo">
                        <select className={inputCls} value={vehicle} onChange={(e) => setVehicle(e.target.value as Vehicle)}>
                          <option>Motocicleta</option>
                          <option>Carro</option>
                          <option>Utilitário</option>
                        </select>
                      </Field>
                      <Field label="Placa">
                        <input name="plate" required className={cn(inputCls, 'uppercase')} placeholder="ABC-1D23" maxLength={8} />
                      </Field>
                    </div>
                    {employment === 'autonomous' ? (
                      <Field label="Número da CNH" hint="Verificação automática: 11 dígitos">
                        <input name="cnh" required inputMode="numeric" className={inputCls} placeholder="00000000000" maxLength={14} />
                      </Field>
                    ) : (
                      <Field label="Código de verificação da empresa" hint="Código fornecido pelo gestor (demonstração: SMART-EMP)">
                        <input name="companyCode" required className={cn(inputCls, 'uppercase font-mono')} placeholder="EMP-XXXX" />
                      </Field>
                    )}
                  </div>
                )}

                {role === 'admin' && (
                  <div className="flex flex-col gap-gutter-md p-gutter-md rounded-md bg-surface-container-low dark:bg-secondary border border-border dark:border-on-surface-variant">
                    <Field label="Loja">
                      <input name="store" defaultValue="Mercado Central" className={inputCls} />
                    </Field>
                    <Field label="Código convite" hint="Código fornecido pela administração (demonstração: SMART-ADM)">
                      <input name="invite" required className={cn(inputCls, 'uppercase font-mono')} />
                    </Field>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-gutter-md">
                  <Field label="Senha" hint="Mínimo de 8 caracteres">
                    <input name="password" type="password" required minLength={8} className={inputCls} autoComplete="new-password" />
                  </Field>
                  <Field label="Confirmar">
                    <input name="confirm" type="password" required className={inputCls} autoComplete="new-password" />
                  </Field>
                </div>
                <button type="submit" disabled={busy} className={cn(btnPrimary, 'w-full disabled:opacity-50')}>
                  {busy ? 'Criando conta…' : 'Criar conta e confirmar e-mail'}
                </button>
              </form>
            )}
          </section>

          <div className="flex justify-center lg:hidden">
            <InstallButton />
          </div>
        </div>
      </main>

      <Sheet
        open={!!companyCode}
        onClose={() => {
          setCompanyCode(null)
          if (session) router.replace(ROLE_HOME[session.role])
        }}
        title="Empresa cadastrada"
      >
        <p className="font-body text-body-md text-on-surface dark:text-on-secondary leading-relaxed">
          Compartilhe este código com seus entregadores vinculados para que eles se cadastrem na sua empresa.
        </p>
        <div className="p-gutter-lg rounded-lg bg-primary-container text-on-primary-container text-center font-mono text-headline-lg tracking-widest">
          {companyCode}
        </div>
        <button
          type="button"
          className={cn(btnPrimary, 'w-full')}
          onClick={() => {
            navigator.clipboard?.writeText(companyCode ?? '').catch(() => {})
            toast('Código copiado')
            setCompanyCode(null)
            if (session) router.replace(ROLE_HOME[session.role])
          }}
        >
          <Icon name="content_copy" className="text-[18px]" />
          Copiar e continuar
        </button>
      </Sheet>
    </div>
  )
}
