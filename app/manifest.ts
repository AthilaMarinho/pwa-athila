import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'SmartMarket Delivery',
    short_name: 'SmartMarket',
    description: 'Logística inteligente para supermercados: pedidos, rotas, equipe e monitoramento ao vivo.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F4F7F5',
    theme_color: '#142D27',
    lang: 'pt-BR',
    categories: ['business', 'productivity', 'shopping'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Pedidos', url: '/pedidos', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Monitoramento', url: '/monitoramento', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  }
}
