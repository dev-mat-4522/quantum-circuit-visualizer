'use client'

import { PALETTE_GATES, type GateName } from '@/lib/types'
import { cn } from '@/lib/utils'

const GATE_STYLES: Record<string, string> = {
  h: 'bg-primary text-primary-foreground',
  x: 'bg-secondary text-secondary-foreground border border-border',
  y: 'bg-secondary text-secondary-foreground border border-border',
  z: 'bg-secondary text-secondary-foreground border border-border',
  s: 'bg-phase text-primary-foreground',
  t: 'bg-phase text-primary-foreground',
  cx: 'bg-accent text-accent-foreground border border-primary/40',
  cz: 'bg-accent text-accent-foreground border border-primary/40',
  measure: 'bg-muted text-muted-foreground border border-border',
}

export function gateStyle(name: string): string {
  return GATE_STYLES[name] ?? 'bg-secondary text-secondary-foreground border border-border'
}

interface GatePaletteProps {
  selected: GateName | null
  onSelect: (name: GateName | null) => void
}

export function GatePalette({ selected, onSelect }: GatePaletteProps) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        Gate palette
      </h2>
      <div className="grid grid-cols-5 gap-2 md:grid-cols-3">
        {PALETTE_GATES.map((gate) => (
          <button
            key={gate.name}
            type="button"
            title={gate.description}
            aria-pressed={selected === gate.name}
            onClick={() => onSelect(selected === gate.name ? null : gate.name)}
            className={cn(
              'flex size-11 items-center justify-center rounded-md font-mono text-sm font-bold transition-all',
              gateStyle(gate.name),
              selected === gate.name
                ? 'ring-2 ring-ring ring-offset-2 ring-offset-background'
                : 'opacity-80 hover:opacity-100',
            )}
          >
            {gate.label}
          </button>
        ))}
      </div>
      <p className="text-pretty text-xs leading-relaxed text-muted-foreground">
        {selected === null
          ? 'Select a gate, then click a wire to place it. Click a placed gate to remove it.'
          : PALETTE_GATES.find((g) => g.name === selected)?.kind === 'controlled'
            ? 'Click a wire to set the control, then another wire for the target.'
            : `Click a wire to place ${selected.toUpperCase()}.`}
      </p>
    </div>
  )
}
