"use client"

import { useState } from "react"
import type { SimulationResult } from "@/lib/types"
import { QSphere } from "./q-sphere"
import { AmplitudeBars } from "./amplitude-bars"
import { Histogram } from "./histogram"
import { BlochSpheres } from "./bloch-spheres"

const TABS = [
  { id: "qsphere", label: "Q-sphere" },
  { id: "amplitudes", label: "Amplitudes" },
  { id: "histogram", label: "Histogram" },
  { id: "bloch", label: "Bloch" },
] as const

type TabId = (typeof TABS)[number]["id"]

export function VizPanel({ result }: { result: SimulationResult | null }) {
  const [tab, setTab] = useState<TabId>("qsphere")

  return (
    <section aria-label="State visualizations" className="flex flex-col rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <h2 className="text-sm font-semibold text-foreground">Visualization</h2>
        <div role="tablist" aria-label="Visualization type" className="flex gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                tab === t.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-72 p-4">
        {!result ? (
          <div className="flex h-64 items-center justify-center">
            <p className="text-sm text-muted-foreground">Run a circuit to see its quantum state.</p>
          </div>
        ) : (
          <>
            {tab === "qsphere" && <QSphere statevector={result.statevector} numQubits={result.num_qubits} />}
            {tab === "amplitudes" && (
              <div className="max-h-96 overflow-y-auto pr-1">
                <AmplitudeBars statevector={result.statevector} />
              </div>
            )}
            {tab === "histogram" && <Histogram result={result} />}
            {tab === "bloch" && <BlochSpheres vectors={result.bloch_vectors} />}
          </>
        )}
      </div>
    </section>
  )
}
