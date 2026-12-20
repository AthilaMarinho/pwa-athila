'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { useApp } from '@/lib/store'
import { AccountSettings } from '@/components/sm/account-settings'
import { InstallButton } from '@/components/sm/pwa'
import { Icon, PageTitle, Switch, card, mutedText, toast } from '@/components/sm/ui'

export default function MaisPage() {
  const theme = useApp((s) => s.theme)
  const setTheme = useApp((s) => s.setTheme)
  const resetDemo = useApp((s) => s.resetDemo)
  const logout = useApp((s) => s.logout)
  const companies = useApp((s) => s.companies)
  const router = useRouter()

  const links = [
    { href: '/monitoramento', icon: 'radar', title: 'Monitoramento ao vivo', desc: 'Mapa, frota e ocorrências em tempo real' },
    { href: '/rotas', icon: 'alt_route', title: 'Planejar rotas', desc: 'Otimização por prioridade e distância' },
    { href: '/equipe', icon: 'badge', title: 'Gestão da equipe', desc: 'Status, veículos e contatos' },
    { href: '/relatorios', icon: 'bar_chart', title: 'Relatórios', desc: 'Entregas, faturamento e desempenho' },
  ]

  return (
    <>
      <PageTitle title="Mais" subtitle="Ferramentas e preferências" />
      <InstallButton variant="card" className="lg:hidden" />

      <div className="grid md:grid-cols-2 gap-gutter-md">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className={cn(card, 'p-gutter-md flex items-center gap-gutter-md hover:border-primary-dark transition-colors duration-state-change')}>
            <span className="w-10 h-10 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
              <Icon name={l.icon} />
            </span>
            <span className="flex-1 flex flex-col">
              <span className="font-title text-title-md text-on-surface dark:text-on-secondary">{l.title}</span>
              <span className={mutedText}>{l.desc}</span>
            </span>
            <Icon name="chevron_right" className="text-neutral-40" />
          </Link>
        ))}
      </div>

      <AccountSettings />

      <section className={cn(card, 'divide-y divide-border dark:divide-on-surface-variant')}>
        <div className="p-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <Icon name="dark_mode" className="text-primary-dark dark:text-primary" />
            <span className="font-title text-title-md text-on-surface dark:text-on-secondary">Tema escuro</span>
          </div>
          <Switch checked={theme === 'dark'} onChange={(v) => setTheme(v ? 'dark' : 'light')} label="Alternar tema escuro" />
        </div>
        <div className="p-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex flex-col">
            <span className="font-title text-title-md text-on-surface dark:text-on-secondary">Empresas parceiras</span>
            <span className={mutedText}>{companies.map((c) => c.name).join(', ')}</span>
          </div>
          <span className="font-mono text-mono-sm text-on-surface-variant dark:text-primary-container">{companies.length}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            resetDemo()
            toast('Dados de demonstração restaurados')
          }}
          className="w-full p-gutter-md flex items-center gap-gutter-sm text-left hover:bg-surface-container dark:hover:bg-secondary"
        >
          <Icon name="restart_alt" className="text-warning" />
          <span className="flex-1 font-title text-title-md text-on-surface dark:text-on-secondary">Restaurar dados de demonstração</span>
        </button>
        <button
          type="button"
          onClick={() => {
            logout()
            router.replace('/')
          }}
          className="w-full p-gutter-md flex items-center gap-gutter-sm text-left text-danger hover:bg-danger-container"
        >
          <Icon name="logout" />
          <span className="font-title text-title-md">Terminar sessão</span>
        </button>
      </section>
    </>
  )
}
