import React, { useState } from "react"
import { ChevronDown, ChevronUp } from "@/components/ui/iconify-icons"

export interface MapLegendProps {
  position?: "bottomleft" | "bottomright" | "topleft" | "topright"
  title?: string
  clusterCount?: number
  totalPins?: number
  defaultOpen?: boolean
  className?: string
}

export const MapLegend: React.FC<MapLegendProps> = ({
  position = "bottomright",
  title = "AMBANG SKOR PRIORITAS",
  clusterCount = 5,
  totalPins = 27,
  defaultOpen = false,
  className = "",
}) => {
  const [open, setOpen] = useState(defaultOpen)

  const posClasses = {
    bottomleft: "bottom-3 left-3",
    bottomright: "bottom-3 right-3",
    topleft: "top-3 left-3",
    topright: "top-3 right-3",
  }

  return (
    <div
      className={`absolute z-[1000] pointer-events-auto ${posClasses[position]} ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          aria-label="Buka legenda peta"
          className="flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-md backdrop-blur-md transition-all hover:bg-white hover:shadow-lg cursor-pointer"
        >
          <span className="flex items-center gap-1" aria-hidden="true">
            <span className="h-2 w-2 rounded-full bg-rose-600" />
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span>Legenda</span>
          {totalPins !== undefined && (
            <span className="hidden sm:inline text-[10px] font-medium text-slate-400">
              · {totalPins} Sekolah
            </span>
          )}
          <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
        </button>
      ) : (
        <div className="w-[240px] sm:w-[260px] rounded-xl border border-slate-200/90 bg-white/95 p-3 shadow-lg backdrop-blur-md text-xs">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-expanded={true}
            aria-label="Tutup legenda peta"
            className="mb-2 flex w-full items-center justify-between gap-2 text-left cursor-pointer group"
          >
            <span className="font-bold text-[10px] uppercase tracking-wider text-slate-400 group-hover:text-slate-600 transition-colors">
              {title}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400 group-hover:text-slate-600 transition-colors shrink-0" />
          </button>

          <div className="space-y-1.5 font-medium">
            <div className="flex items-center gap-2 text-rose-700">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-600 shadow-sm shrink-0" />
              <span className="font-semibold">&gt; 70 Kritis</span>
              <span className="text-[10px] text-slate-400 ml-auto">Tindakan Segera</span>
            </div>

            <div className="flex items-center gap-2 text-amber-700">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shadow-sm shrink-0" />
              <span className="font-semibold">40–70 Sedang</span>
              <span className="text-[10px] text-slate-400 ml-auto">Verifikasi Lapangan</span>
            </div>

            <div className="flex items-center gap-2 text-emerald-700">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-sm shrink-0" />
              <span className="font-semibold">&lt; 40 Rendah</span>
              <span className="text-[10px] text-slate-400 ml-auto">Pemantauan Rutin</span>
            </div>
          </div>

          {(clusterCount !== undefined || totalPins !== undefined) && (
            <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500 gap-2">
              <span>{totalPins} Sekolah Terpetakan</span>
              <span className="font-bold text-slate-700">{clusterCount} Klaster Spasial</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default MapLegend
