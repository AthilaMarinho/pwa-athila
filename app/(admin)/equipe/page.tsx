'use client'

import { useState, type FormEvent } from 'react'
import { cn } from '@/lib/utils'
import { useApp } from '@/lib/store'
import type { Driver, DriverStatus, Vehicle } from '@/lib/types'
import { DriverAvatar } from '@/components/sm/shared'
import { Badge, Chip, Field, Icon, PageTitle, Segmented, Sheet, btnPrimary, btnSmall, card, inputCls, mutedText, toast } from '@/components/sm/ui'

const STATUSES: DriverStatus[] = ['Disponível', 'Em rota', 'Pausado', 'Offline']

export default function EquipePage() {
  const drivers = useApp((s) => s.drivers)
  const orders = useApp((s) => s.orders)
  const companies = useApp((s) => s.companies)
  const addDriver = useApp((s) => s.addDriver)
  const setDriverStatus = useApp((s) => s.setDriverStatus)
  const removeDriver = useApp((s) => s.removeDriver)
  const [filter, setFilter] = useState<'Todos' | DriverStatus>('Todos')
  const [adding, setAdding] = useState(false)
  const [vehicle, setVehicle] = useState<Vehicle>('Motocicleta')
  const [openId, setOpenId] = useState<number | null>(null)
  const open = drivers.find((d) => d.id === openId)

  const list = drivers.filter((d) => filter === 'Todos' || d.status === filter)

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const g = (k: string) => String(f.get(k) ?? '').trim()
    addDriver({
      name: g('name'),
      email: g('email'),
      phone: g('phone'),
      vehicle,
      plate: g('plate').toUpperCase(),
      capacity: vehicle === 'Motocicleta' ? 25 : vehicle === 'Carro' ? 100 : 300,
      status: 'Disponível',
      employmentType: 'company',
      cnhVerified: true,
    })
    setAdding(false)
    toast('Entregador adicionado')
  }

  const delivered = (d: Driver) => orders.filter((o) => o.driverId === d.id && o.status === 'Entregue').length

  return (
    <>
      <PageTitle
        title="Equipe"
        subtitle={`${drivers.length} entregadores cadastrados`}
        action={
          <button type="button" className={btnPrimary} onClick={() => setAdding(true)}>
            <Icon name="person_add" className="text-[18px]" />
            <span className="hidden sm:inline">Adicionar</span>
          </button>
        }
      />

      <div className={cn(card, 'p-gutter-md flex items-center gap-gutter-md')}>
        <Icon name="key" className="text-primary-dark dark:text-primary" />
        <div className="flex-1 min-w-0">
          <p className="font-label text-label-lg text-on-surface dark:text-on-secondary">Código para entregadores vinculados</p>
          <p className={mutedText}>Use no cadastro do app para vincular à loja</p>
        </div>
        <button
          type="button"
          className="font-mono text-mono-sm px-gutter-sm py-1 rounded-md bg-primary-container text-on-primary-container"
          onClick={() => {
            navigator.clipboard?.writeText(companies[0]?.verificationCode ?? '').catch(() => {})
            toast('Código copiado')
          }}
        >
          {companies[0]?.verificationCode}
        </button>
      </div>

      <div className="flex gap-gutter-sm overflow-x-auto -mx-page-margin px-page-margin pb-1 lg:flex-wrap">
        {(['Todos', ...STATUSES] as const).map((s) => (
          <Chip key={s} active={filter === s} onClick={() => setFilter(s)}>
            {s} ({s === 'Todos' ? drivers.length : drivers.filter((d) => d.status === s).length})
          </Chip>
        ))}
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-gutter-md">
        {list.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setOpenId(d.id)}
            className={cn(card, 'p-gutter-md flex items-center gap-gutter-md text-left hover:border-primary-dark transition-colors duration-state-change')}
          >
            <DriverAvatar driver={d} />
            <div className="flex-1 min-w-0 flex flex-col">
              <span className="font-title text-title-md text-on-surface dark:text-on-secondary truncate">{d.name}</span>
              <span className={cn(mutedText, 'truncate')}>
                {d.vehicle} • <span className="font-mono">{d.plate}</span> • {d.location}
              </span>
            </div>
            <div className="flex flex-col items-end gap-gutter-xs">
              <Badge tone={d.status === 'Disponível' ? 'success' : d.status === 'Em rota' ? 'warning' : 'neutral'}>{d.status}</Badge>
              <span className="inline-flex items-center gap-0.5 font-body text-body-sm text-on-surface-variant dark:text-primary-container">
                <Icon name="star" filled className="text-[14px] text-warning" />
                {d.rating.toFixed(1)}
              </span>
            </div>
          </button>
        ))}
      </div>

      <Sheet open={adding} onClose={() => setAdding(false)} title="Adicionar entregador">
        <form onSubmit={submit} className="flex flex-col gap-gutter-md">
          <Field label="Nome completo">
            <input name="name" required minLength={3} className={inputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-gutter-md">
            <Field label="E-mail">
              <input name="email" type="email" required className={inputCls} />
            </Field>
            <Field label="Telefone">
              <input name="phone" type="tel" required className={inputCls} />
            </Field>
          </div>
          <Segmented
            label="Veículo"
            value={vehicle}
            onChange={setVehicle}
            options={[
              { value: 'Motocicleta', label: 'Moto' },
              { value: 'Carro', label: 'Carro' },
              { value: 'Utilitário', label: 'Utilitário' },
            ]}
          />
          <Field label="Placa">
            <input name="plate" required maxLength={8} className={cn(inputCls, 'uppercase font-mono')} />
          </Field>
          <button type="submit" className={cn(btnPrimary, 'w-full')}>
            Salvar entregador
          </button>
        </form>
      </Sheet>

      <Sheet open={!!open} onClose={() => setOpenId(null)} title={open?.name ?? ''}>
        {open && (
          <>
            <div className="flex items-center gap-gutter-md">
              <DriverAvatar driver={open} size="lg" />
              <div className="flex flex-col gap-gutter-xs">
                <span className={mutedText}>
                  {open.employmentType === 'company' ? 'Vinculado à loja' : 'Autônomo'} • {open.vehicle} até {open.capacity} kg
                </span>
                <Badge tone={open.cnhVerified ? 'success' : 'warning'}>{open.cnhVerified ? 'CNH verificada' : 'CNH pendente'}</Badge>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-gutter-sm text-center">
              {[
                ['Entregas', String(delivered(open))],
                ['Avaliação', open.rating.toFixed(1)],
                ['Local', open.location],
              ].map(([k, v]) => (
                <div key={k} className="p-gutter-sm rounded-md bg-surface-container-low dark:bg-secondary">
                  <div className={mutedText}>{k}</div>
                  <div className="font-title text-title-md text-on-surface dark:text-on-secondary truncate">{v}</div>
                </div>
              ))}
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-lg text-on-surface dark:text-on-secondary">Status</span>
              <Segmented
                label="Status do entregador"
                value={open.status}
                onChange={(s) => {
                  setDriverStatus(open.id, s)
                  toast(`Status: ${s}`)
                }}
                options={STATUSES.map((s) => ({ value: s, label: s }))}
              />
            </div>
            <div className="flex gap-gutter-sm">
              <a href={`tel:${open.phone.replace(/\D/g, '')}`} className={cn(btnSmall, 'flex-1 border border-border text-on-surface dark:text-on-secondary py-gutter-sm')}>
                <Icon name="call" className="text-[16px]" />
                Ligar
              </a>
              <a
                href={`https://wa.me/55${open.phone.replace(/\D/g, '')}`}
                target="_blank"
                rel="noreferrer"
                className={cn(btnSmall, 'flex-1 border border-border text-on-surface dark:text-on-secondary py-gutter-sm')}
              >
                <Icon name="chat" className="text-[16px]" />
                WhatsApp
              </a>
              <button
                type="button"
                disabled={open.status === 'Em rota'}
                className={cn(btnSmall, 'bg-danger-container text-on-danger-container py-gutter-sm')}
                onClick={() => {
                  removeDriver(open.id)
                  setOpenId(null)
                  toast('Entregador removido')
                }}
              >
                <Icon name="delete" className="text-[16px]" />
                Remover
              </button>
            </div>
          </>
        )}
      </Sheet>
    </>
  )
}
