'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { ROLE_HOME, useApp } from '@/lib/store'
import type { Role } from '@/lib/types'
import { InstallButton } from './pwa'
import { Icon, Sheet, Switch, mutedText, useHydrated } from './ui'

export interface NavItem {
  href: string
  label: string
  icon: string
}

export const NAV: Record<Role, NavItem[]> = {
  admin: [
    { href: '/painel', label: 'Início', icon: 'dashboard' },
    { href: '/pedidos', label: 'Pedidos', icon: 'shopping_bag' },
    { href: '/rotas', label: 'Rotas', icon: 'route' },
    { href: '/equipe', label: 'Equipe', icon: 'group' },
    { href: '/mais', label: 'Mais', icon: 'menu' },
  ],
  delivery: [
    { href: '/entregador', label: 'Rota', icon: 'route' },
    { href: '/entregador/historico', label: 'Histórico', icon: 'history' },
    { href: '/entregador/perfil', label: 'Perfil', icon: 'person' },
  ],
  company: [
    { href: '/empresa', label: 'Pedidos', icon: 'shopping_bag' },
    { href: '/empresa/novo', label: 'Novo', icon: 'add_box' },
    { href: '/empresa/perfil', label: 'Empresa', icon: 'storefront' },
  ],
}

const ROLE_LABEL: Record<Role, string> = { admin: 'Gestor', delivery: 'Entregador', company: 'Parceiro' }

function isActive(pathname: string, href: string, items: NavItem[]) {
  if (pathname === href) return true
  if (href === '/mais' && pathname === '/monitoramento') return true
  if (!pathname.startsWith(href + '/')) return false
  return !items.some((i) => i.href.length > href.length && (pathname === i.href || pathname.startsWith(i.href + '/')))
}

export function AppShell({ role, children }: { role: Role; children: ReactNode }) {
  const hydrated = useHydrated()
  const router = useRouter()
  const pathname = usePathname()
  const session = useApp((s) => s.session)
  const items = NAV[role]

  useEffect(() => {
    if (!hydrated) return
    if (!session) router.replace('/')
    else if (session.role !== role) router.replace(ROLE_HOME[session.role])
  }, [hydrated, session, role, router])

  if (!hydrated || !session || session.role !== role) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <div className="w-14 h-14 rounded-lg bg-secondary text-on-secondary flex items-center justify-center animate-pulse">
          <Icon name="local_shipping" className="text-[28px]" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh lg:flex">
      <Sidebar role={role} items={items} pathname={pathname} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Header role={role} />
        <main className="flex-1 w-full max-w-md md:max-w-3xl lg:max-w-6xl mx-auto p-page-margin lg:p-gutter-xl pb-28 lg:pb-gutter-xl flex flex-col gap-gutter-lg lg:gap-gutter-xl">
          {children}
        </main>
      </div>
      <BottomNav items={items} pathname={pathname} />
    </div>
  )
}

function Sidebar({ role, items, pathname }: { role: Role; items: NavItem[]; pathname: string }) {
  return (
    <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 sticky top-0 h-dvh bg-surface border-r border-border dark:bg-on-background dark:border-on-surface-variant p-gutter-lg gap-gutter-xl">
      <div className="flex items-center gap-gutter-sm">
        <div className="w-10 h-10 rounded-md bg-secondary text-on-secondary flex items-center justify-center">
          <Icon name="local_shipping" />
        </div>
        <div className="flex flex-col">
          <span className="font-title text-title-md text-on-surface dark:text-on-secondary">SmartMarket</span>
          <span className={mutedText}>Delivery • {ROLE_LABEL[role]}</span>
        </div>
      </div>
      <nav aria-label="Navegação principal" className="flex flex-col gap-gutter-xs">
        {[...items, ...(role === 'admin' ? [{ href: '/monitoramento', label: 'Monitoramento', icon: 'radar' }] : [])].map((it) => {
          const active = isActive(pathname, it.href, items) && !(it.href === '/mais' && pathname === '/monitoramento')
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded-md font-label text-label-lg transition-colors duration-state-change',
                active
                  ? 'bg-primary-container text-on-primary-container dark:bg-primary-dark dark:text-on-primary-dark'
                  : 'text-on-surface-variant hover:bg-surface-container dark:text-primary-container dark:hover:bg-secondary',
              )}
            >
              <Icon name={it.icon} filled={active} className="text-[22px]" />
              {it.label}
            </Link>
          )
        })}
      </nav>
      <div className="mt-auto flex flex-col gap-gutter-md">
        <InstallButton variant="card" />
        <p className={mutedText}>Mercado Central • Fortaleza, CE</p>
      </div>
    </aside>
  )
}

function BottomNav({ items, pathname }: { items: NavItem[]; pathname: string }) {
  return (
    <nav
      aria-label="Navegação principal"
      className="lg:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md md:max-w-3xl z-30 bg-surface border-t border-border px-gutter-sm pt-gutter-xs pb-safe dark:bg-on-background dark:border-on-surface-variant grid"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((it) => {
        const active = isActive(pathname, it.href, items)
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex flex-col items-center justify-center gap-0.5 py-gutter-xs rounded-lg transition-colors duration-state-change',
              active
                ? 'text-primary-dark dark:text-primary'
                : 'text-neutral-40 dark:text-primary-container hover:text-on-surface dark:hover:text-on-secondary',
            )}
          >
            <span className={cn('flex items-center justify-center w-12 h-7 rounded-full transition-colors duration-state-change', active && 'bg-primary-container dark:bg-primary-dark')}>
              <Icon name={it.icon} filled={active} className="text-[22px]" />
            </span>
            <span className="font-label text-label-sm">{it.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

function Header({ role }: { role: Role }) {
  const session = useApp((s) => s.session)!
  const companies = useApp((s) => s.companies)
  const drivers = useApp((s) => s.drivers)
  const notifications = useApp((s) => s.notifications)
  const markAllRead = useApp((s) => s.markAllRead)
  const theme = useApp((s) => s.theme)
  const setTheme = useApp((s) => s.setTheme)
  const logout = useApp((s) => s.logout)
  const router = useRouter()
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const visible = notifications.filter((n) => !n.role || n.role === role)
  const unread = visible.filter((n) => n.unread).length

  const company = companies.find((c) => c.id === session.companyId)
  const driver = drivers.find((d) => d.id === session.driverId)
  const title = role === 'company' ? company?.name ?? session.name : role === 'delivery' ? driver?.name ?? session.name : 'Mercado Central'
  const subtitle =
    role === 'delivery' ? `${driver?.vehicle ?? ''} • ${driver?.plate ?? ''}` : role === 'company' ? company?.segment ?? 'Parceiro' : 'Fortaleza, CE'
  const icon = role === 'delivery' ? 'two_wheeler' : 'storefront'
  const initials = (session.name || 'AD')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()

  const doLogout = () => {
    logout()
    router.replace('/')
  }

  const toneCls = {
    warning: 'bg-warning-container text-on-warning-container',
    danger: 'bg-danger-container text-on-danger-container',
    success: 'bg-success-container text-on-success-container',
    neutral: 'bg-surface-container-low dark:bg-secondary border border-border dark:border-on-surface-variant text-on-surface dark:text-on-secondary',
  }

  return (
    <>
      <header className="sticky top-0 z-20 bg-surface/90 backdrop-blur-md border-b border-border dark:bg-on-background/90 dark:border-on-surface-variant">
        <div className="w-full max-w-md md:max-w-3xl lg:max-w-6xl mx-auto px-page-margin lg:px-gutter-xl py-gutter-md flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <div className="w-9 h-9 rounded-md bg-secondary text-on-secondary flex items-center justify-center shrink-0 lg:hidden">
              <Icon name={icon} />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-title text-title-md text-on-surface dark:text-on-secondary truncate">{title}</span>
              <span className={cn(mutedText, 'truncate')}>{subtitle}</span>
            </div>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <InstallButton variant="icon" className="lg:hidden" />
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label={`Abrir notificações (${unread} pendentes)`}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface text-on-surface border border-border hover:bg-surface-container transition-colors duration-state-change dark:bg-on-background dark:text-on-secondary dark:border-on-surface-variant"
            >
              <Icon name="notifications" />
              {unread > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-danger-container text-on-danger-container font-label text-label-sm tabular-nums"
                >
                  {unread}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              aria-label="Perfil e preferências"
              className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container font-label text-label-lg flex items-center justify-center border border-border dark:border-on-surface-variant hover:opacity-90"
            >
              {initials}
            </button>
          </div>
        </div>
      </header>

      <Sheet
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        title="Notificações"
      >
        <div className="flex justify-end -mt-gutter-sm">
          <button type="button" onClick={markAllRead} className="font-label text-label-sm text-primary-dark dark:text-primary hover:underline">
            Marcar todas como lidas
          </button>
        </div>
        <div className="flex flex-col gap-gutter-sm">
          {visible.length === 0 && <p className={mutedText}>Nenhuma notificação.</p>}
          {visible.slice(0, 15).map((n) => (
            <div key={n.id} className={cn('p-gutter-md rounded-md', toneCls[n.tone], !n.unread && 'opacity-65')}>
              <div className="flex items-start justify-between gap-gutter-sm">
                <span className="font-label text-label-lg">{n.title}</span>
                {n.unread && <span className="w-2 h-2 rounded-full bg-primary-dark mt-1.5 shrink-0" aria-label="Não lida" />}
              </div>
              <p className="font-body text-body-sm opacity-80">{n.meta}</p>
            </div>
          ))}
        </div>
      </Sheet>

      <Sheet
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title={
          <span className="flex items-center gap-gutter-md">
            <span className="w-11 h-11 rounded-full bg-primary-container text-on-primary-container font-title text-title-md flex items-center justify-center">
              {initials}
            </span>
            <span className="flex flex-col">
              <span>{session.name}</span>
              <span className="font-mono text-mono-sm font-medium text-on-surface-variant dark:text-primary-container">{session.email}</span>
            </span>
          </span>
        }
      >
        <div className="p-gutter-md rounded-lg bg-surface-container-low dark:bg-secondary border border-border dark:border-on-surface-variant flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <Icon name="dark_mode" className="text-primary-dark dark:text-primary" />
            <div className="flex flex-col">
              <span className="font-title text-title-md text-on-surface dark:text-on-secondary">Tema escuro</span>
              <span className={mutedText}>{theme === 'dark' ? 'Modo escuro ativo' : 'Modo claro ativo'}</span>
            </div>
          </div>
          <Switch checked={theme === 'dark'} onChange={(v) => setTheme(v ? 'dark' : 'light')} label="Alternar tema escuro" />
        </div>
        <InstallButton variant="card" />
        <button
          type="button"
          onClick={doLogout}
          className="w-full py-gutter-md rounded-md bg-danger-container text-on-danger-container font-label text-label-lg flex items-center justify-center gap-gutter-sm hover:opacity-90"
        >
          <Icon name="logout" className="text-[18px]" />
          Terminar sessão
        </button>
      </Sheet>
    </>
  )
}
