'use client'

import { useEffect, useRef } from 'react'

import 'leaflet/dist/leaflet.css'

import { ORIGIN_LATLNG, ORIGIN_NAME, latLngFor } from '@/lib/geo'
import type { DeliveryRoute, Driver, Order } from '@/lib/types'

const ROUTE_COLORS = ['#16A36A', '#2563EB', '#D97706', '#9333EA', '#DC2626']

export interface LeafletMapProps {
  routes: DeliveryRoute[]
  orders: Order[]
  drivers: Driver[]
  selectedDriverId?: number
  onSelectDriver?: (id: number) => void
  highlightOrderIds?: string[]
}

/** Mapa real (OpenStreetMap via Leaflet) com rotas, paradas e GPS dos entregadores. */
export default function LeafletMap({
  routes,
  orders,
  drivers,
  selectedDriverId,
  onSelectDriver,
  highlightOrderIds,
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<unknown>(null)
  const layerRef = useRef<unknown>(null)
  const propsRef = useRef({ routes, orders, drivers, selectedDriverId, highlightOrderIds })
  propsRef.current = { routes, orders, drivers, selectedDriverId, highlightOrderIds }
  const fittedRef = useRef(false)
  const onSelectRef = useRef(onSelectDriver)
  onSelectRef.current = onSelectDriver

  useEffect(() => {
    let cancelled = false
    async function init() {
      const L = (await import('leaflet')).default
      if (cancelled || !containerRef.current || mapRef.current) return
      const map = L.map(containerRef.current, { scrollWheelZoom: false })
      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map)
      let tileErrors = 0
      tiles.on('tileerror', () => {
        tileErrors += 1
        if (tileErrors === 6) {
          map.removeLayer(tiles)
          L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
            attribution: '&copy; OpenStreetMap &copy; CARTO',
            maxZoom: 19,
          }).addTo(map)
        }
      })
      requestAnimationFrame(() => map.invalidateSize())
      setTimeout(() => map.invalidateSize(), 350)
      mapRef.current = map
      layerRef.current = L.layerGroup().addTo(map)
      draw(L)
    }

    function draw(L: typeof import('leaflet')) {
      const map = mapRef.current as import('leaflet').Map
      const layer = layerRef.current as import('leaflet').LayerGroup
      if (!map || !layer) return
      layer.clearLayers()
      const { routes, orders, drivers, selectedDriverId, highlightOrderIds } = propsRef.current
      const bounds: [number, number][] = [[ORIGIN_LATLNG.lat, ORIGIN_LATLNG.lng]]

      const pin = (label: string, bg: string, size = 26) =>
        L.divIcon({
          className: '',
          html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${bg};color:#fff;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font:700 10px system-ui">${label}</div>`,
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        })

      L.marker([ORIGIN_LATLNG.lat, ORIGIN_LATLNG.lng], { icon: pin('M', '#142D27', 28) })
        .bindPopup(ORIGIN_NAME)
        .addTo(layer)

      routes.forEach((route, i) => {
        const color = ROUTE_COLORS[i % ROUTE_COLORS.length]
        const stops = route.orderIds
          .map((id) => orders.find((o) => o.id === id))
          .filter((o): o is Order => Boolean(o))
        const stopPoint = (o: Order): [number, number] =>
          o.lat != null && o.lng != null ? [o.lat, o.lng] : (() => { const p = latLngFor(o.neighborhood); return [p.lat, p.lng] })()
        const points: [number, number][] = [
          [ORIGIN_LATLNG.lat, ORIGIN_LATLNG.lng],
          ...stops.map(stopPoint),
        ]
        bounds.push(...points)
        const line = L.polyline(points, {
          color,
          weight: selectedDriverId === route.driverId ? 5 : 3,
          dashArray: route.status === 'Planejada' ? '6 6' : undefined,
          opacity: selectedDriverId && selectedDriverId !== route.driverId ? 0.35 : 0.9,
        }).addTo(layer)
        if (points.length > 1) {
          const coords = points.map(([lat, lng]) => `${lng},${lat}`).join(';')
          fetch(`https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`)
            .then((r) => r.json())
            .then((data) => {
              const geometry = data?.routes?.[0]?.geometry?.coordinates as [number, number][] | undefined
              if (geometry?.length) line.setLatLngs(geometry.map(([lng, lat]) => [lat, lng]))
            })
            .catch(() => {})
        }
        stops.forEach((order, idx) => {
          const [plat, plng] = stopPoint(order)
          const p = { lat: plat, lng: plng }
          const bg =
            order.status === 'Entregue' ? '#16A36A' : order.status === 'Com ocorrência' ? '#E45757' : '#142D27'
          L.marker([p.lat, p.lng], { icon: pin(String(idx + 1), bg, 22) })
            .bindPopup(
              `<b>${order.id}</b> — ${order.customer}<br>${order.address} — ${order.neighborhood}<br>Status: ${order.status}`,
            )
            .addTo(layer)
        })
      })

      const highlighted = (highlightOrderIds ?? [])
        .map((id) => orders.find((o) => o.id === id))
        .filter((o): o is Order => Boolean(o))
      highlighted.forEach((order) => {
        const p =
          order.lat != null && order.lng != null
            ? { lat: order.lat, lng: order.lng }
            : latLngFor(order.neighborhood)
        bounds.push([p.lat, p.lng])
        L.marker([p.lat, p.lng], { icon: pin('•', '#D97706', 20) })
          .bindPopup(`<b>${order.id}</b> — ${order.neighborhood}`)
          .addTo(layer)
      })

      drivers
        .filter((d) => d.lat != null && d.lng != null)
        .forEach((driver) => {
          bounds.push([driver.lat!, driver.lng!])
          const marker = L.marker([driver.lat!, driver.lng!], {
            icon: pin(driver.initials, selectedDriverId === driver.id ? '#16A36A' : '#2563EB', 30),
          })
            .bindPopup(
              `<b>${driver.name}</b><br>${driver.status}${
                driver.lastLocationAt
                  ? `<br>GPS às ${new Date(driver.lastLocationAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
                  : ''
              }`,
            )
            .addTo(layer)
          marker.on('click', () => onSelectRef.current?.(driver.id))
        })

      if (!fittedRef.current) {
        fittedRef.current = true
        if (bounds.length > 1) map.fitBounds(bounds, { padding: [24, 24], maxZoom: 14 })
        else map.setView([ORIGIN_LATLNG.lat, ORIGIN_LATLNG.lng], 13)
      }
    }

    void init()
    const redraw = async () => {
      const L = (await import('leaflet')).default
      if (!cancelled && mapRef.current) draw(L)
    }
    void redraw()
    return () => {
      cancelled = true
    }
  }, [routes, orders, drivers, selectedDriverId, highlightOrderIds])

  useEffect(
    () => () => {
      const map = mapRef.current as import('leaflet').Map | null
      map?.remove()
      mapRef.current = null
    },
    [],
  )

  return <div ref={containerRef} className="absolute inset-0" aria-label="Mapa de entregas" />
}
