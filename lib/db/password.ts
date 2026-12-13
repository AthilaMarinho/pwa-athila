import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

/** Hash de senha com scrypt (node:crypto), sem dependência extra. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `scrypt:${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, expected] = stored.split(':')
  if (scheme !== 'scrypt' || !salt || !expected) return false
  const actual = scryptSync(password, salt, 64)
  const expectedBuf = Buffer.from(expected, 'hex')
  return actual.length === expectedBuf.length && timingSafeEqual(actual, expectedBuf)
}
