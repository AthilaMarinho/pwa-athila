/** Gera o payload Pix "copia e cola" (BR Code) para cobrança por pedido. */
function field(id: string, value: string): string {
  return `${id}${String(value.length).padStart(2, '0')}${value}`
}

function crc16(payload: string): string {
  let crc = 0xffff
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

const normalize = (value: string, max: number) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 ]/g, '')
    .trim()
    .slice(0, max)
    .toUpperCase()

export function pixPayload(options: {
  pixKey: string
  merchantName: string
  city?: string
  amount: number
  txid: string
}): string {
  const merchantAccount = field('00', 'br.gov.bcb.pix') + field('01', options.pixKey.trim())
  const additionalData = field('05', normalize(options.txid, 25).replace(/ /g, '') || '***')
  const payload =
    field('00', '01') +
    field('26', merchantAccount) +
    field('52', '0000') +
    field('53', '986') +
    (options.amount > 0 ? field('54', options.amount.toFixed(2)) : '') +
    field('58', 'BR') +
    field('59', normalize(options.merchantName, 25) || 'SMARTMARKET') +
    field('60', normalize(options.city ?? 'FORTALEZA', 15) || 'FORTALEZA') +
    field('62', additionalData) +
    '6304'
  return payload + crc16(payload)
}
