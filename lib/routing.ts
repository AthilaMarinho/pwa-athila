/**
 * Otimização de rota pelas ruas (OSRM Trip, gratuito, sem chave).
 * Reordena as paradas pela sequência mais rápida a partir da origem e
 * devolve distância/tempo reais de direção. Falha suave: retorna null.
 */
export interface OptimizedTrip<T> {
  ordered: T[]
  distanceKm: number
  etaMin: number
}

export async function optimizeTrip<T>(
  origin: { lat: number; lng: number },
  stops: { item: T; lat: number; lng: number }[],
): Promise<OptimizedTrip<T> | null> {
  if (stops.length < 2) return null
  const coords = [origin, ...stops].map((p) => `${p.lng},${p.lat}`).join(';')
  try {
    const res = await fetch(
      `https://router.project-osrm.org/trip/v1/driving/${coords}?source=first&roundtrip=false&overview=false`,
      { signal: AbortSignal.timeout(6000), headers: { 'User-Agent': 'SmartMarketDelivery/1.0' } },
    )
    if (!res.ok) return null
    const data = (await res.json()) as {
      code?: string
      trips?: { distance: number; duration: number }[]
      waypoints?: { waypoint_index: number }[]
    }
    const trip = data.trips?.[0]
    const waypoints = data.waypoints
    if (data.code !== 'Ok' || !trip || !waypoints || waypoints.length !== stops.length + 1) return null
    // waypoints[i] corresponde à entrada i; waypoint_index é a posição na rota
    const ordered = stops
      .map((stop, i) => ({ item: stop.item, position: waypoints[i + 1].waypoint_index }))
      .sort((a, b) => a.position - b.position)
      .map((s) => s.item)
    return {
      ordered,
      distanceKm: Math.round((trip.distance / 1000) * 10) / 10,
      etaMin: Math.max(1, Math.round(trip.duration / 60)),
    }
  } catch {
    return null
  }
}
