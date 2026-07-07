'use client'

import { useState } from 'react'
import { Minus, Plus, RotateCcw, Undo2 } from 'lucide-react'
import { GatePalette } from './gate-palette'
import { CircuitCanvas } from './circuit-canvas'
import {
  MAX_QUBITS,
  PALETTE_GATES,
  type Circuit,
  type Gate,
  type GateName,
} from '@/lib/types'

const MIN_QUBITS = 1

interface ComposerPanelProps {
  circuit: Circuit
  onChange: (circuit: Circuit) => void
}

export function ComposerPanel({ circuit, onChange }: ComposerPanelProps) {
  const [selectedGate, setSelectedGate] = useState<GateName | null>(null)
  const [pendingControl, setPendingControl] = useState<number | null>(null)
  const [history, setHistory] = useState<Circuit[]>([])

  const commit = (next: Circuit) => {
    setHistory((h) => [...h.slice(-19), circuit])
    onChange(next)
  }

  const handleSelectGate = (name: GateName | null) => {
    setSelectedGate(name)
    setPendingControl(null)
  }

  const handleWireClick = (qubit: number) => {
    if (!selectedGate) return
    const kind = PALETTE_GATES.find((g) => g.name === selectedGate)?.kind

    if (kind === 'controlled') {
      if (pendingControl === null) {
        setPendingControl(qubit)
        return
      }
      if (pendingControl === qubit) {
        setPendingControl(null)
        return
      }
      const gate: Gate = { name: selectedGate, targets: [qubit], controls: [pendingControl] }
      commit({ ...circuit, gates: [...circuit.gates, gate] })
      setPendingControl(null)
      return
    }

    const gate: Gate = { name: selectedGate, targets: [qubit] }
    commit({ ...circuit, gates: [...circuit.gates, gate] })
  }

  const handleGateRemove = (index: number) => {
    commit({ ...circuit, gates: circuit.gates.filter((_, i) => i !== index) })
  }

  const handleUndo = () => {
    const prev = history[history.length - 1]
    if (!prev) return
    setHistory((h) => h.slice(0, -1))
    onChange(prev)
    setPendingControl(null)
  }

  const handleClear = () => {
    if (circuit.gates.length === 0) return
    commit({ ...circuit, gates: [] })
    setPendingControl(null)
  }

  const setNumQubits = (n: number) => {
    const clamped = Math.max(MIN_QUBITS, Math.min(MAX_QUBITS, n))
    if (clamped === circuit.num_qubits) return
    setPendingControl(null)
    commit({
      num_qubits: clamped,
      gates: circuit.gates.filter((g) =>
        [...g.targets, ...(g.controls ?? [])].every((q) => q < clamped),
      ),
    })
  }

  return (
    <section aria-label="Circuit composer" className="flex flex-col gap-4 lg:flex-row">
      <div className="shrink-0 lg:w-48">
        <GatePalette selected={selectedGate} onSelect={handleSelectGate} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            className="flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1"
            aria-label="Number of qubits"
          >
            <button
              type="button"
              onClick={() => setNumQubits(circuit.num_qubits - 1)}
              disabled={circuit.num_qubits <= MIN_QUBITS}
              className="rounded p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
              aria-label="Remove qubit"
            >
              <Minus className="size-3.5" />
            </button>
            <span className="min-w-16 text-center font-mono text-xs text-foreground">
              {circuit.num_qubits} qubit{circuit.num_qubits > 1 ? 's' : ''}
            </span>
            <button
              type="button"
              onClick={() => setNumQubits(circuit.num_qubits + 1)}
              disabled={circuit.num_qubits >= MAX_QUBITS}
              className="rounded p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
              aria-label="Add qubit"
            >
              <Plus className="size-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
            >
              <Undo2 className="size-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={circuit.gates.length === 0}
              className="flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground disabled:opacity-30"
            >
              <RotateCcw className="size-3.5" />
              Clear
            </button>
          </div>
        </div>

        {selectedGate && pendingControl !== null && (
          <p className="font-mono text-xs text-primary" aria-live="polite">
            {`Control on q${pendingControl} - click another wire for the target.`}
          </p>
        )}

        <CircuitCanvas
          numQubits={circuit.num_qubits}
          gates={circuit.gates}
          pendingControl={pendingControl}
          placementActive={selectedGate !== null}
          onWireClick={handleWireClick}
          onGateRemove={handleGateRemove}
        />
      </div>
    </section>
  )
}
