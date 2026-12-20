'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { cn } from '@/lib/utils'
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
      <input {...props} className={cn(inputCls, 'pl-10 py-gutter-md')} />
    </div>
  )
}

export function AuthScreen() {
  const hydrated = useHydrated()
  const router = useRouter()
  const session = useApp((s) => s.session)
  const login = useApp((s) => s.login)
  const register = useApp((s) => s.register)
  const [mode, setMode] = useState<'login' | 'register'>('login')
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

  const onLogin = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    const r = await login(email, password)
    if (!r.ok) return setError(r.error)
    toast('Bem-vindo de volta!')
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
    if (get('password').length < 6) return setError('A senha deve ter pelo menos 6 caracteres.')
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
    const r = await register(payload)
    if (!r.ok) return setError(r.error)
    if (r.code) setCompanyCode(r.code)
    else toast('Conta criada com sucesso!')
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
              value={mode}
              onChange={(m) => {
                setMode(m)
                setError('')
              }}
              options={[
                { value: 'login', label: 'Entrar' },
                { value: 'register', label: 'Criar conta' },
              ]}
            />
            <h2 className="font-headline text-headline-md text-on-surface dark:text-on-secondary">
              {mode === 'login' ? 'Acesse sua conta' : 'Crie sua conta'}
            </h2>

            {error && (
              <p role="alert" className="p-gutter-sm rounded-md bg-danger-container text-on-danger-container font-body text-body-sm">
                {error}
              </p>
            )}

            {mode === 'login' ? (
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
                <button type="submit" className={cn(btnPrimary, 'w-full')}>
                  Entrar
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
                  <Field label="Senha">
                    <input name="password" type="password" required minLength={6} className={inputCls} autoComplete="new-password" />
                  </Field>
                  <Field label="Confirmar">
                    <input name="confirm" type="password" required className={inputCls} autoComplete="new-password" />
                  </Field>
                </div>
                <button type="submit" className={cn(btnPrimary, 'w-full')}>
                  Criar conta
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
