import React from "react"
import { cn } from "@/lib/utils"

export type SemanticTone = "success" | "warning" | "danger" | "info" | "neutral"

const PILL_TONES: Record<SemanticTone, string> = {
  success:
    "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-[#12261E] dark:text-[#7AD3A8] dark:border-[#1F4233]",
  warning:
    "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-[#292012] dark:text-[#E9C06B] dark:border-[#47361B]",
  danger:
    "bg-[#FFF1F2] text-[#BE123C] border-[#FECDD3] dark:bg-[#2B1519] dark:text-[#EE8E9D] dark:border-[#4B2229]",
  info:
    "bg-[#EBF3FC] text-[#0B3052] border-[#BFDBFE] dark:bg-[#152238] dark:text-[#8AB4F8] dark:border-[#233A5E]",
  neutral:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#1D2024] dark:text-[#B4B9C2] dark:border-[#272B31]",
}

export function StatusPill({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode
  tone?: SemanticTone
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold leading-tight whitespace-nowrap",
        PILL_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function BentoCard({
  title,
  subtitle,
  right,
  children,
  className,
  bodyClassName,
}: {
  title?: React.ReactNode
  subtitle?: React.ReactNode
  right?: React.ReactNode
  children?: React.ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section
      className={cn(
        "rounded-[20px] border border-[#CBD5E1] bg-white p-5 transition-colors dark:border-[#272B31] dark:bg-[#141619]",
        className,
      )}
    >
      {(title || subtitle || right) && (
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-[#F3F4F6]">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-[#8A909B]">
                {subtitle}
              </p>
            )}
          </div>
          {right && <div className="flex items-center gap-2 shrink-0">{right}</div>}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  )
}

export function BentoKpiCard({
  title,
  value,
  sub1,
  sub2,
  icon,
  badge,
  badgeTone = "info",
  hero = false,
  className,
}: {
  title: string
  value: React.ReactNode
  sub1?: string
  sub2?: string
  icon: React.ReactNode
  badge?: React.ReactNode
  badgeTone?: SemanticTone
  hero?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        "rounded-[20px] border p-[18px] flex flex-col gap-3 transition-colors",
        hero
          ? "bg-[#0B3052] border-[#0B3052] text-white dark:bg-[#102A4C] dark:border-[#26436B]"
          : "bg-white border-[#CBD5E1] text-slate-900 dark:bg-[#141619] dark:border-[#272B31] dark:text-[#F3F4F6]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className={cn(
            "h-[38px] w-[38px] rounded-[12px] flex items-center justify-center shrink-0",
            hero
              ? "bg-white text-[#0B3052] dark:bg-[#193B68] dark:text-[#93C5FD]"
              : "bg-slate-100 text-[#0B3052] dark:bg-[#1D2024] dark:text-[#5B93F5]",
          )}
        >
          {icon}
        </div>
        {badge && <StatusPill tone={badgeTone}>{badge}</StatusPill>}
      </div>

      <p
        className={cn(
          "text-xs font-medium",
          hero ? "text-slate-200 dark:text-[#CBD5E1]" : "text-slate-600 dark:text-[#8A909B]",
        )}
      >
        {title}
      </p>

      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "text-[26px] font-extrabold leading-none tracking-tight tabular-nums",
            hero ? "text-white" : "text-slate-900 dark:text-[#F3F4F6]",
          )}
        >
          {value}
        </span>
        {(sub1 || sub2) && (
          <div
            className={cn(
              "flex flex-col text-[10px] leading-tight",
              hero ? "text-[#93C5FD]" : "text-slate-500 dark:text-[#8A909B]",
            )}
          >
            {sub1 && <span>{sub1}</span>}
            {sub2 && <span>{sub2}</span>}
          </div>
        )}
      </div>
    </div>
  )
}

export function TrackModeTabs({
  mode,
  onChange,
  klasterCount,
  mandiriCount,
  klasterIcon,
  mandiriIcon,
}: {
  mode: "klaster" | "mandiri"
  onChange: (next: "klaster" | "mandiri") => void
  klasterCount: number
  mandiriCount: number
  klasterIcon?: React.ReactNode
  mandiriIcon?: React.ReactNode
}) {
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-[#CBD5E1] bg-white p-1 dark:border-[#272B31] dark:bg-[#1D2024]">
      <button
        type="button"
        onClick={() => onChange("klaster")}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[11px] transition-colors cursor-pointer",
          mode === "klaster"
            ? "bg-[#0B3052] text-white font-bold dark:bg-[#2264E6]"
            : "text-slate-600 font-semibold hover:text-slate-900 dark:text-[#B4B9C2] dark:hover:text-[#F3F4F6]",
        )}
      >
        {klasterIcon}
        <span>Track Klaster Issue ({klasterCount})</span>
      </button>
      <button
        type="button"
        onClick={() => onChange("mandiri")}
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[11px] transition-colors cursor-pointer",
          mode === "mandiri"
            ? "bg-[#0B3052] text-white font-bold dark:bg-[#2264E6]"
            : "text-slate-600 font-semibold hover:text-slate-900 dark:text-[#B4B9C2] dark:hover:text-[#F3F4F6]",
        )}
      >
        {mandiriIcon}
        <span>Track Issue Mandiri ({mandiriCount})</span>
      </button>
    </div>
  )
}
