export interface Point {
  x: number
  y: number
}

export const ORIGIN: Point = { x: 60, y: 140 }
export const ORIGIN_NAME = 'Mercado Central'

export const NEIGHBORHOODS: Record<string, Point> = {
  Aldeota: { x: 150, y: 90 },
  Meireles: { x: 205, y: 48 },
  Varjota: { x: 252, y: 58 },
  'Dionísio Torres': { x: 225, y: 128 },
  Cocó: { x: 285, y: 150 },
  Papicu: { x: 318, y: 80 },
  Fátima: { x: 140, y: 175 },
  Benfica: { x: 30, y: 82 },
  Centro: { x: 95, y: 46 },
}

export const NEIGHBORHOOD_NAMES = Object.keys(NEIGHBORHOODS)

const KM_PER_UNIT = 0.048

export function pointFor(neighborhood: string): Point {
  return NEIGHBORHOODS[neighborhood] ?? { x: 180, y: 100 }
}

function dist(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

export function pathDistanceKm(stops: string[]): number {
  let total = 0
  let cur = ORIGIN
  for (const s of stops) {
    const p = pointFor(s)
    total += dist(cur, p)
    cur = p
  }
  return Math.round(total * KM_PER_UNIT * 10) / 10
}

export function estimateEtaMin(distanceKm: number, stops: number) {
  return Math.round(distanceKm * 2.3 + stops * 4)
}

/** Nearest-neighbour ordering, keeping urgent stops ahead of normal ones. */
export function optimizeOrder<T extends { neighborhood: string; priority: string }>(items: T[]): T[] {
  const urgent = items.filter((i) => i.priority === 'Alta')
  const normal = items.filter((i) => i.priority !== 'Alta')
  const result: T[] = []
  let cur = ORIGIN
  for (const group of [urgent, normal]) {
    const pool = [...group]
    while (pool.length) {
      let best = 0
      for (let i = 1; i < pool.length; i++) {
        if (dist(cur, pointFor(pool[i].neighborhood)) < dist(cur, pointFor(pool[best].neighborhood))) best = i
      }
      const [next] = pool.splice(best, 1)
      result.push(next)
      cur = pointFor(next.neighborhood)
    }
  }
  return result
}

export function formatKm(km: number) {
  return `${km.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`
}

export function formatBRL(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function nowTime() {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

export function initialsOf(name: string) {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || '??'
  )
}
