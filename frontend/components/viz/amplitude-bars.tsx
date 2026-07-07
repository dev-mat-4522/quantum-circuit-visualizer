"use client"

import type { StatevectorEntry } from "@/lib/types"

function phaseColor(phase: number): string {
  const hue = ((phase + Math.PI) / (2 * Math.PI)) * 360
  return `hsl(${hue.toFixed(0)}, 85%, 60%)`
}

/**
 * Amplitude bar chart: one bar per basis state showing |amplitude|,
 * colored by phase, with probability labels.
 */
export function AmplitudeBars({ statevector }: { statevector: StatevectorEntry[] }) {
  const maxMag = Math.max(...statevector.map((e) => e.magnitude), 1e-9)
  const many = statevector.length > 16

  return (
    <div className="flex flex-col gap-1.5" role="img" aria-label="Amplitude bar chart of the quantum state">
      {statevector.map((e) => {
        const widthPct = (e.magnitude / maxMag) * 100
        const negligible = e.probability < 1e-6
        return (
          <div key={e.basis} className="flex items-center gap-2">
            <span
              className={`w-20 shrink-0 text-right font-mono ${many ? "text-[10px]" : "text-xs"} ${negligible ? "text-muted-foreground/50" : "text-foreground"}`}
            >
              {`|${e.basis}\u27E9`}
            </span>
            <div className="h-4 flex-1 overflow-hidden rounded-sm bg-secondary">
              {!negligible && (
                <div
                  className="h-full rounded-sm transition-all duration-300"
                  style={{ width: `${widthPct}%`, backgroundColor: phaseColor(e.phase) }}
                />
              )}
            </div>
            <span
              className={`w-24 shrink-0 font-mono ${many ? "text-[10px]" : "text-xs"} ${negligible ? "text-muted-foreground/50" : "text-muted-foreground"}`}
            >
              {negligible ? "0" : `${(e.probability * 100).toFixed(1)}%`}
              {!negligible && (
                <span className="text-muted-foreground/70">{` \u2220${e.phase.toFixed(2)}`}</span>
              )}
            </span>
          </div>
        )
      })}
    </div>
  )
}
