'use client'

import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { create } from 'zustand'
import { cn } from '@/lib/utils'
import { useApp } from '@/lib/store'
import type { OrderStatus, Tone } from '@/lib/types'

export function Icon({ name, className, filled }: { name: string; className?: string; filled?: boolean }) {
  return (
    <span
      className={cn('material-symbols-outlined text-[20px]', className)}
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
      aria-hidden="true"
    >
      {name}
    </span>
  )
}

export const card =
  'bg-surface border border-border rounded-xl shadow-[0_1px_2px_rgba(20,45,39,0.05),0_4px_16px_rgba(20,45,39,0.04)] dark:bg-on-background dark:border-on-surface-variant'

export const inputCls =
  'w-full rounded-md border border-border bg-surface px-gutter-md py-gutter-sm text-body-md text-on-surface placeholder:text-neutral-40 focus:border-primary-dark focus:ring-2 focus:ring-primary/20 focus:outline-none transition-colors duration-state-change dark:bg-on-background dark:text-on-secondary dark:border-on-surface-variant'

export const labelText = 'font-label text-label-lg text-on-surface dark:text-on-secondary'
export const mutedText = 'font-body text-body-sm text-on-surface-variant dark:text-primary-container'

export const btnPrimary =
  'inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary-dark text-on-primary-dark font-label text-label-lg hover:bg-secondary active:scale-[0.98] transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none'

export const btnOutline =
  'inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md border border-border bg-surface text-on-surface font-label text-label-sm hover:bg-surface-container transition-colors duration-state-change dark:bg-on-background dark:text-on-secondary dark:border-on-surface-variant'

export const btnSmall =
  'inline-flex items-center justify-center gap-1 px-gutter-sm py-1.5 rounded-md font-label text-label-sm transition-colors duration-state-change disabled:opacity-50'

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-gutter-xs">
      <span className={labelText}>{label}</span>
      {children}
      {hint && <span className={mutedText}>{hint}</span>}
    </label>
  )
}

const toneCls: Record<Tone, string> = {
  success: 'bg-success-container text-on-success-container',
  warning: 'bg-warning-container text-on-warning-container',
  danger: 'bg-danger-container text-on-danger-container',
  neutral: 'bg-surface-container text-on-surface-variant dark:bg-secondary dark:text-primary-container',
}

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex w-fit shrink-0 items-center px-gutter-sm py-0.5 rounded-full font-label text-label-sm whitespace-nowrap',
        toneCls[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export const statusTone: Record<OrderStatus, Tone> = {
  Pendente: 'warning',
  'Pronto para envio': 'success',
  'Em rota': 'neutral',
  Entregue: 'success',
  'Com ocorrência': 'danger',
  Cancelado: 'danger',
}

export function Chip({ active, children, onClick }: { active: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'shrink-0 px-gutter-md py-gutter-xs rounded-full font-label text-label-sm transition-colors duration-state-change',
        active
          ? 'bg-secondary text-on-secondary dark:bg-primary-dark'
          : 'bg-surface border border-border text-on-surface-variant hover:text-on-surface dark:bg-on-background dark:border-on-surface-variant dark:text-primary-container',
      )}
    >
      {children}
    </button>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid gap-gutter-xs p-1 rounded-md bg-background border border-border dark:bg-secondary dark:border-on-surface-variant"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'py-gutter-sm px-gutter-xs rounded-sm font-label text-label-sm transition-colors duration-state-change',
            value === o.value
              ? 'bg-secondary text-on-secondary dark:bg-primary-dark'
              : 'text-on-surface-variant hover:text-on-surface dark:text-primary-container',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-state-change',
        checked ? 'bg-primary-dark' : 'bg-border dark:bg-on-surface-variant',
      )}
    >
      <span
        className={cn(
          'pointer-events-none inline-block h-6 w-6 rounded-full bg-surface shadow-sm transition-transform duration-state-change',
          checked ? 'translate-x-5' : 'translate-x-0',
        )}
      />
    </button>
  )
}

export function Sheet({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  wide?: boolean
}) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-[70] bg-secondary/50 backdrop-blur-[2px] flex items-end md:items-center justify-center md:p-gutter-xl"
      onClick={onClose}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          'animate-sheet-up w-full bg-surface dark:bg-on-background rounded-t-xl md:rounded-xl p-gutter-lg flex flex-col gap-gutter-md shadow-lg max-h-[90vh] overflow-y-auto outline-none pb-safe',
          wide ? 'max-w-md md:max-w-xl' : 'max-w-md',
        )}
      >
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 id={titleId} className="font-headline text-headline-md text-on-surface dark:text-on-secondary">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-8 h-8 rounded-full bg-surface-container dark:bg-secondary flex items-center justify-center text-on-surface dark:text-on-secondary shrink-0"
          >
            <Icon name="close" className="text-[18px]" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

const useToastStore = create<{ msg: string | null; show: (m: string) => void }>((set) => {
  let t: ReturnType<typeof setTimeout> | undefined
  return {
    msg: null,
    show: (msg) => {
      clearTimeout(t)
      set({ msg })
      t = setTimeout(() => set({ msg: null }), 2600)
    },
  }
})

export const toast = (m: string) => useToastStore.getState().show(m)

export function Toaster() {
  const msg = useToastStore((s) => s.msg)
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed bottom-24 lg:bottom-8 left-1/2 -translate-x-1/2 z-[60] bg-secondary text-on-secondary dark:bg-primary-dark px-gutter-lg py-gutter-sm rounded-full shadow-md font-label text-label-lg max-w-[90vw] text-center transition-all duration-surface-enter',
        msg ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none',
      )}
    >
      {msg}
    </div>
  )
}

export function EmptyState({ icon, title, text }: { icon: string; title: string; text?: string }) {
  return (
    <div className={cn(card, 'p-gutter-xl text-center flex flex-col items-center gap-gutter-xs')}>
      <Icon name={icon} className="text-neutral-40 text-[32px] dark:text-primary-container" />
      <p className="font-title text-title-md text-on-surface dark:text-on-secondary">{title}</p>
      {text && <p className={mutedText}>{text}</p>}
    </div>
  )
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <section className="flex items-center justify-between gap-gutter-sm">
      <div className="flex flex-col min-w-0">
        <h1 className="font-headline text-headline-lg text-on-background dark:text-on-secondary text-balance">{title}</h1>
        {subtitle && <p className={mutedText}>{subtitle}</p>}
      </div>
      {action}
    </section>
  )
}

export function SectionHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-gutter-sm">
      <h2 className="font-title text-title-md text-on-surface dark:text-on-secondary">{title}</h2>
      {action}
    </div>
  )
}

const subscribeHydration = (cb: () => void) => useApp.persist.onFinishHydration(cb)
export function useHydrated() {
  return useSyncExternalStore(
    subscribeHydration,
    () => useApp.persist.hasHydrated(),
    () => false,
  )
}
