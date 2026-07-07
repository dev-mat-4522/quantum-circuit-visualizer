"use client"

import { useMemo } from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts"
import type { SimulationResult } from "@/lib/types"

/**
 * Measurement histogram from shot counts, compared against the exact
 * theoretical probability distribution.
 */
export function Histogram({ result }: { result: SimulationResult }) {
  const data = useMemo(() => {
    const totalShots = Object.values(result.counts).reduce((a, b) => a + b, 0) || 1
    const probByBasis = new Map(result.statevector.map((e) => [e.basis, e.probability]))
    const keys = new Set<string>([...Object.keys(result.counts)])
    for (const [basis, p] of probByBasis) {
      if (p > 1e-6) keys.add(basis)
    }
    return [...keys]
      .sort()
      .map((basis) => ({
        basis: `|${basis}\u27E9`,
        measured: ((result.counts[basis] ?? 0) / totalShots) * 100,
        exact: (probByBasis.get(basis) ?? 0) * 100,
      }))
  }, [result])

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis
            dataKey="basis"
            tick={{ fill: "var(--color-muted-foreground)", fontSize: 11, fontFamily: "var(--font-mono)" }}
            axisLine={{ stroke: "var(--color-border)" }}
            tickLine={false}
            interval={data.length > 12 ? "preserveStartEnd" : 0}
            angle={data.length > 8 ? -45 : 0}
            textAnchor={data.length > 8 ? "end" : "middle"}
            height={data.length > 8 ? 56 : 24}
          />
          <YAxis
            unit="%"
            tick={{ fill: "var(--color-muted-foreground)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          <Tooltip
            cursor={{ fill: "var(--color-secondary)", opacity: 0.5 }}
            contentStyle={{
              backgroundColor: "var(--color-popover)",
              border: "1px solid var(--color-border)",
              borderRadius: "8px",
              fontSize: "12px",
              fontFamily: "var(--font-mono)",
            }}
            labelStyle={{ color: "var(--color-foreground)" }}
            formatter={(value, name) => [
              `${Number(value ?? 0).toFixed(1)}%`,
              name === "measured" ? "Measured" : "Exact",
            ]}
          />
          <Bar dataKey="measured" fill="var(--color-primary)" radius={[3, 3, 0, 0]} name="measured" />
          <Bar dataKey="exact" fill="var(--chart-2)" radius={[3, 3, 0, 0]} name="exact" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
