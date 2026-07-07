"use client"

import { useCallback, useState } from "react"
import { Loader2, Play } from "lucide-react"
import { ComposerPanel } from "@/components/composer/composer-panel"
import { PresetPanel } from "@/components/presets/preset-panel"
import { ResultsPanel } from "@/components/results/results-panel"
import { VizPanel } from "@/components/viz/viz-panel"
import { simulate } from "@/lib/api"
import type { Circuit, IterationSnapshot, Preset, SimulationResult } from "@/lib/types"

const SHOT_OPTIONS = [256, 1024, 4096, 16384]

const INITIAL_CIRCUIT: Circuit = {
  num_qubits: 2,
  gates: [
    { name: "h", targets: [0] },
    { name: "cx", targets: [1], controls: [0] },
  ],
}

export function Workbench() {
  const [circuit, setCircuit] = useState<Circuit>(INITIAL_CIRCUIT)
  const [shots, setShots] = useState(1024)
  const [result, setResult] = useState<SimulationResult | null>(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadedPreset, setLoadedPreset] = useState<string | null>(null)
  const [iterationSnapshots, setIterationSnapshots] = useState<IterationSnapshot[] | undefined>(undefined)

  const handleCircuitChange = useCallback((next: Circuit) => {
    setCircuit(next)
    // Manual edits invalidate preset-specific context
    setLoadedPreset(null)
    setIterationSnapshots(undefined)
  }, [])

  const handleRun = useCallback(async () => {
    setRunning(true)
    setError(null)
    try {
      const res = await simulate(circuit, shots)
      setResult(res)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulation failed")
    } finally {
      setRunning(false)
    }
  }, [circuit, shots])

  const handlePresetLoad = useCallback((preset: Preset) => {
    setCircuit({ num_qubits: preset.num_qubits, gates: preset.gates })
    setLoadedPreset(preset.name)
    setIterationSnapshots(preset.meta.iteration_snapshots)
    setResult(null)
    setError(null)
  }, [])

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6">
      {/* Composer + run bar */}
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-sm font-semibold text-foreground">Circuit composer</h1>
            {loadedPreset && (
              <span className="rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 font-mono text-[11px] text-primary">
                {loadedPreset}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="shots" className="text-xs text-muted-foreground">
              Shots
            </label>
            <select
              id="shots"
              value={shots}
              onChange={(e) => setShots(Number(e.target.value))}
              className="rounded-md border border-border bg-background px-2 py-1.5 font-mono text-xs text-foreground outline-none focus:ring-2 focus:ring-ring"
            >
              {SHOT_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s.toLocaleString()}
                </option>
              ))}
            </select>
            <button
              onClick={handleRun}
              disabled={running}
              className="flex items-center gap-2 rounded-md bg-primary px-4 py-1.5 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {running ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="size-3.5" aria-hidden="true" />
              )}
              Run
            </button>
          </div>
        </div>

        <ComposerPanel circuit={circuit} onChange={handleCircuitChange} />

        {error && (
          <p role="alert" className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        )}
      </div>

      {/* Presets | Visualization | Results */}
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <PresetPanel onLoad={handlePresetLoad} />
        <div className="flex min-w-0 flex-col gap-4">
          <VizPanel result={result} />
          <ResultsPanel result={result} iterationSnapshots={iterationSnapshots} />
        </div>
      </div>
    </div>
  )
}
