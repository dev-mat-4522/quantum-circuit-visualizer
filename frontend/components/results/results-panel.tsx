"use client"

import { useMemo, useState } from "react"
import { Line, LineChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts"
import { ChevronDown, ChevronRight } from "lucide-react"
import type { IterationSnapshot, SimulationResult } from "@/lib/types"

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg border border-border bg-secondary/40 px-3 py-2">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="font-mono text-sm text-foreground">{value}</span>
    </div>
  )
}

export function ResultsPanel({
  result,
  iterationSnapshots,
}: {
  result: SimulationResult | null
  iterationSnapshots?: IterationSnapshot[]
}) {
  const [diagramOpen, setDiagramOpen] = useState(false)

  const topOutcomes = useMemo(() => {
    if (!result) return []
    const total = Object.values(result.counts).reduce((a, b) => a + b, 0) || 1
    return Object.entries(result.counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([basis, count]) => ({ basis, count, pct: (count / total) * 100 }))
  }, [result])

  const amplificationData = useMemo(
    () =>
      (iterationSnapshots ?? []).map((s) => ({
        iteration: s.iteration,
        probability: s.marked_probability * 100,
      })),
    [iterationSnapshots],
  )

  if (!result) {
    return (
      <section aria-label="Results" className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold text-foreground">Results</h2>
        <p className="mt-3 text-sm text-muted-foreground">
          Build a circuit (or load an algorithm preset) and press Run.
        </p>
      </section>
    )
  }

  return (
    <section aria-label="Results" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4">
      <h2 className="text-sm font-semibold text-foreground">Results</h2>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Qubits" value={String(result.num_qubits)} />
        <Stat label="Depth" value={String(result.depth)} />
        <Stat label="Gates" value={String(result.total_gates)} />
        <Stat label="Shots" value={result.shots.toLocaleString()} />
      </div>

      {/* Gate counts */}
      <div className="flex flex-wrap gap-1.5">
        {Object.entries(result.gate_counts).map(([name, count]) => (
          <span
            key={name}
            className="rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs text-secondary-foreground"
          >
            {`${name.toUpperCase()} \u00D7${count}`}
          </span>
        ))}
      </div>

      {/* Top outcomes */}
      <div>
        <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Top measurement outcomes
        </h3>
        <div className="flex flex-col gap-1">
          {topOutcomes.map((o) => (
            <div key={o.basis} className="flex items-center gap-2">
              <span className="w-24 shrink-0 font-mono text-xs text-foreground">{`|${o.basis}\u27E9`}</span>
              <div className="h-3.5 flex-1 overflow-hidden rounded-sm bg-secondary">
                <div className="h-full rounded-sm bg-primary" style={{ width: `${o.pct}%` }} />
              </div>
              <span className="w-28 shrink-0 text-right font-mono text-xs text-muted-foreground">
                {`${o.count} (${o.pct.toFixed(1)}%)`}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-1.5 text-[10px] text-muted-foreground">
          Little-endian labels: rightmost bit is qubit 0 (Qiskit convention).
        </p>
      </div>

      {/* Grover amplification chart */}
      {amplificationData.length > 1 && (
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Grover amplitude amplification
          </h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={amplificationData} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis
                  dataKey="iteration"
                  tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }}
                  axisLine={{ stroke: "var(--color-border)" }}
                  tickLine={false}
                  label={{
                    value: "iteration",
                    position: "insideBottomRight",
                    offset: -2,
                    fill: "var(--color-muted-foreground)",
                    fontSize: 10,
                  }}
                />
                <YAxis
                  unit="%"
                  domain={[0, 100]}
                  tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={44}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [`${Number(value ?? 0).toFixed(1)}%`, "P(marked)"]}
                  labelFormatter={(label) => `Iteration ${label}`}
                />
                <Line
                  type="monotone"
                  dataKey="probability"
                  stroke="var(--chart-2)"
                  strokeWidth="2"
                  dot={{ fill: "var(--chart-2)", r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-1 text-[10px] text-muted-foreground">
            Probability of measuring the marked state after each oracle + diffuser round.
          </p>
        </div>
      )}

      {/* ASCII circuit diagram */}
      <div>
        <button
          onClick={() => setDiagramOpen((o) => !o)}
          aria-expanded={diagramOpen}
          className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {diagramOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          Qiskit circuit diagram
        </button>
        {diagramOpen && (
          <pre className="mt-2 overflow-x-auto rounded-lg border border-border bg-background p-3 font-mono text-[10px] leading-snug text-foreground">
            {result.diagram}
          </pre>
        )}
      </div>
    </section>
  )
}
