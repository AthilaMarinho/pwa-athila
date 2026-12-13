'use client'

import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { cn } from '@/lib/utils'
import { useApp } from '@/lib/store'
import { Icon, Sheet, toast } from './ui'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const usePwa = create<{ deferred: BeforeInstallPromptEvent | null; installed: boolean; isIos: boolean }>(() => ({
  deferred: null,
  installed: false,
  isIos: false,
}))

export function PwaProvider() {
  const theme = useApp((s) => s.theme)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    // Carrega os dados do banco de dados (com fallback local se offline).
    void useApp.getState().hydrate()
  }, [])

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true
    const ua = navigator.userAgent
    usePwa.setState({ installed: standalone, isIos: /iphone|ipad|ipod/i.test(ua) && !/crios|fxios/i.test(ua) })

    const onPrompt = (e: Event) => {
      e.preventDefault()
      usePwa.setState({ deferred: e as BeforeInstallPromptEvent })
    }
    const onInstalled = () => {
      usePwa.setState({ installed: true, deferred: null })
      toast('App instalado com sucesso')
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])
  return null
}

export function InstallButton({ variant = 'pill', className }: { variant?: 'pill' | 'card' | 'icon'; className?: string }) {
  const { deferred, installed, isIos } = usePwa()
  const [help, setHelp] = useState(false)

  const install = async () => {
    if (deferred) {
      await deferred.prompt()
      const { outcome } = await deferred.userChoice
      usePwa.setState({ deferred: null })
      if (outcome === 'accepted') toast('Instalando SmartMarket…')
      return
    }
    setHelp(true)
  }

  if (installed) {
    if (variant === 'icon') return null
    return (
      <div
        className={cn(
          'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container font-body text-body-sm',
          className,
        )}
      >
        <Icon name="check_circle" className="text-[16px]" />
        App instalado neste dispositivo
      </div>
    )
  }

  return (
    <>
      {variant === 'pill' && (
        <button
          type="button"
          onClick={install}
          className={cn(
            'inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-secondary text-on-secondary dark:bg-primary-dark font-label text-label-lg hover:opacity-90 active:scale-[0.98] transition',
            className,
          )}
        >
          <Icon name="install_mobile" className="text-[18px]" />
          Instalar app no celular
        </button>
      )}
      {variant === 'icon' && (
        <button
          type="button"
          onClick={install}
          aria-label="Instalar aplicativo"
          className={cn(
            'inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface text-on-surface border border-border hover:bg-surface-container transition-colors duration-state-change dark:bg-on-background dark:text-on-secondary dark:border-on-surface-variant',
            className,
          )}
        >
          <Icon name="install_mobile" />
        </button>
      )}
      {variant === 'card' && (
        <button
          type="button"
          onClick={install}
          className={cn(
            'w-full p-gutter-md rounded-lg bg-secondary text-on-secondary dark:bg-primary-dark flex items-center gap-gutter-md text-left hover:opacity-95 active:scale-[0.99] transition',
            className,
          )}
        >
          <span className="w-10 h-10 rounded-md bg-primary text-on-primary flex items-center justify-center shrink-0">
            <Icon name="install_mobile" />
          </span>
          <span className="flex flex-col flex-1 min-w-0">
            <span className="font-title text-title-md">Instalar SmartMarket</span>
            <span className="font-body text-body-sm opacity-80">Acesso rápido na tela inicial e uso offline</span>
          </span>
          <Icon name="download" />
        </button>
      )}

      <Sheet open={help} onClose={() => setHelp(false)} title="Instalar no celular">
        <div className="flex flex-col gap-gutter-md font-body text-body-md text-on-surface dark:text-on-secondary">
          {isIos ? (
            <ol className="flex flex-col gap-gutter-sm list-decimal pl-gutter-lg">
              <li>
                Toque no botão <strong>Compartilhar</strong> <Icon name="ios_share" className="text-[18px]" /> na barra do Safari.
              </li>
              <li>
                Escolha <strong>Adicionar à Tela de Início</strong>.
              </li>
              <li>
                Confirme em <strong>Adicionar</strong>.
              </li>
            </ol>
          ) : (
            <ol className="flex flex-col gap-gutter-sm list-decimal pl-gutter-lg">
              <li>
                Abra o menu do navegador <Icon name="more_vert" className="text-[18px]" />.
              </li>
              <li>
                Toque em <strong>Instalar app</strong> ou <strong>Adicionar à tela inicial</strong>.
              </li>
              <li>Confirme a instalação.</li>
            </ol>
          )}
          <p className="font-body text-body-sm text-on-surface-variant dark:text-primary-container">
            Dica: abra o app publicado diretamente no navegador do celular (fora de pré-visualizações) para liberar a instalação automática.
          </p>
        </div>
      </Sheet>
    </>
  )
}
