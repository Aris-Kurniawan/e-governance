import React, { useEffect } from "react"
import { MapContainer as LeafletMapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet"
import L from "leaflet"
import type { LatLngExpression } from "leaflet"

export interface MapContainerProps {
  center?: LatLngExpression
  zoom?: number
  minZoom?: number
  maxZoom?: number
  className?: string
  style?: React.CSSProperties
  children?: React.ReactNode
  scrollWheelZoom?: boolean
  onMapClick?: () => void
  /** Bila diisi, peta otomatis menyesuaikan viewport agar semua titik terlihat. */
  fitPoints?: [number, number][]
}

function MapEvents({ onMapClick }: { onMapClick?: () => void }) {
  useMapEvents({
    click: () => {
      onMapClick?.()
    },
  })
  return null
}

function FitBoundsController({ points }: { points?: [number, number][] }) {
  const map = useMap()
  const key = points ? points.map((p) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`).join("|") : ""

  useEffect(() => {
    if (!points || points.length === 0) return
    if (points.length === 1) {
      map.setView(points[0], 14, { animate: false })
      return
    }
    const bounds = L.latLngBounds(points)
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14, animate: false })
    }
  }, [map, key])

  return null
}

export const MapContainer: React.FC<MapContainerProps> = ({
  center = [-7.1197, 112.4145], // Lamongan Kota
  zoom = 13,
  minZoom = 10,
  maxZoom = 18,
  className = "w-full h-full min-h-[560px]",
  style,
  children,
  scrollWheelZoom = false,
  onMapClick,
  fitPoints,
}) => {
  const tileUrl =
    (import.meta as any).env?.VITE_MAP_TILE_URL ||
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`} style={style}>
      <LeafletMapContainer
        center={center}
        zoom={zoom}
        minZoom={minZoom}
        maxZoom={maxZoom}
        scrollWheelZoom={scrollWheelZoom}
        className="w-full h-full z-0"
        style={{ width: "100%", height: "100%", minHeight: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url={tileUrl}
        />
        {fitPoints && fitPoints.length > 0 && <FitBoundsController points={fitPoints} />}
        {onMapClick && <MapEvents onMapClick={onMapClick} />}
        {children}
      </LeafletMapContainer>
    </div>
  )
}

export default MapContainer
