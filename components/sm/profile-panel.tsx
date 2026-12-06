'use client'

import { useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { useApp } from '@/lib/store'
import { InstallButton } from './pwa'
import { Icon, Switch, card, mutedText } from './ui'

export function ProfilePanel({ rows, extra }: { rows: [string, ReactNode][]; extra?: ReactNode }) {
  const theme = useApp((s) => s.theme)
  const setTheme = useApp((s) => s.setTheme)
  const logout = useApp((s) => s.logout)
  const router = useRouter()

  return (
    <div className="grid lg:grid-cols-2 gap-gutter-lg lg:gap-gutter-xl items-start">
      <section className={cn(card, 'p-gutter-md flex flex-col gap-gutter-sm')}>
        <dl className="flex flex-col gap-gutter-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-gutter-md border-b border-border dark:border-on-surface-variant pb-gutter-sm last:border-0 last:pb-0">
              <dt className={mutedText}>{k}</dt>
              <dd className="font-body text-body-md text-on-surface dark:text-on-secondary text-right">{v}</dd>
            </div>
          ))}
        </dl>
        {extra}
      </section>
      <section className="flex flex-col gap-gutter-md">
        <InstallButton variant="card" />
        <div className={cn(card, 'p-gutter-md flex items-center justify-between gap-gutter-md')}>
          <div className="flex items-center gap-gutter-sm">
            <Icon name="dark_mode" className="text-primary-dark dark:text-primary" />
            <span className="font-title text-title-md text-on-surface dark:text-on-secondary">Tema escuro</span>
          </div>
          <Switch checked={theme === 'dark'} onChange={(v) => setTheme(v ? 'dark' : 'light')} label="Alternar tema escuro" />
        </div>
        <button
          type="button"
          onClick={() => {
            logout()
            router.replace('/')
          }}
          className="w-full py-gutter-md rounded-md bg-danger-container text-on-danger-container font-label text-label-lg flex items-center justify-center gap-gutter-sm hover:opacity-90"
        >
          <Icon name="logout" className="text-[18px]" />
          Terminar sessão
        </button>
      </section>
    </div>
  )
}
