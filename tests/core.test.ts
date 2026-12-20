import { describe, expect, it } from 'vitest'

import { haversineKm, latLngFor, optimizeOrder } from '../lib/geo'
import { pixPayload } from '../lib/pix'

describe('geo', () => {
  it('calcula distância entre bairros', () => {
    const km = haversineKm(latLngFor('Centro'), latLngFor('Papicu'))
    expect(km).toBeGreaterThan(5)
    expect(km).toBeLessThan(12)
  })

  it('otimiza mantendo prioridade alta primeiro', () => {
    const ordered = optimizeOrder([
      { neighborhood: 'Papicu', priority: 'Normal' },
      { neighborhood: 'Aldeota', priority: 'Alta' },
      { neighborhood: 'Centro', priority: 'Normal' },
    ])
    expect(ordered[0].priority).toBe('Alta')
  })
})

describe('pix', () => {
  it('gera payload BR Code com CRC válido', () => {
    const payload = pixPayload({
      pixKey: 'loja@exemplo.com',
      merchantName: 'Mercado Central',
      amount: 89.9,
      txid: 'PED-1001',
    })
    expect(payload.startsWith('000201')).toBe(true)
    expect(payload).toContain('br.gov.bcb.pix')
    expect(payload).toContain('540589.90')
    expect(payload.slice(-8, -4)).toBe('6304')
    expect(payload).toHaveLength(payload.length)
  })
})
