/** Geocodificação gratuita via Nominatim/OpenStreetMap (falha suave). */
export async function geocodeAddress(
  address: string,
  neighborhood: string,
): Promise<{ lat: number; lng: number } | null> {
  const query = `${address}, ${neighborhood}, Fortaleza, CE, Brasil`
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`,
      {
        headers: { 'User-Agent': 'SmartMarketDelivery/1.0 (pwa-athila)' },
        signal: AbortSignal.timeout(4000),
      },
    )
    if (!response.ok) return null
    const results = (await response.json()) as { lat: string; lon: string }[]
    if (!results.length) return null
    return { lat: Number(results[0].lat), lng: Number(results[0].lon) }
  } catch {
    return null
  }
}
