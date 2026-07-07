"use client"

import type { BlochVector } from "@/lib/types"

/**
 * Per-qubit Bloch spheres rendered as fixed-view orthographic SVG projections.
 * Uses a standard view: +z up, +x toward lower-left, +y toward the right.
 * Mixed states (entangled qubits) show a shortened vector with purity < 1.
 */

// Project 3D bloch coords -> 2D screen with a slight tilt
function project(x: number, y: number, z: number): { px: number; py: number } {
  return {
    px: y * 0.94 - x * 0.42,
    py: -(z * 0.94) + x * 0.32,
  }
}

function BlochSphereSvg({ v }: { v: BlochVector }) {
  const R = 62
  const C = 80
  const tip = project(v.x, v.y, v.z)
  const tipX = C + tip.px * R
  const tipY = C + tip.py * R
  const len = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
  const mixed = v.purity < 0.999

  const axisZ = project(0, 0, 1.25)
  const axisY = project(0, 1.25, 0)
  const axisX = project(1.25, 0, 0)

  return (
    <div className="flex flex-col items-center gap-1 rounded-lg border border-border bg-card p-3">
      <svg viewBox="0 0 160 160" className="h-auto w-full max-w-[170px]" role="img" aria-label={`Bloch sphere for qubit ${v.qubit}`}>
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--color-border)" strokeWidth="1" />
        <ellipse cx={C} cy={C} rx={R} ry={R * 0.32} fill="none" stroke="var(--color-border)" strokeWidth="0.75" strokeDasharray="3 3" />

        {/* axes */}
        {[
          { a: axisZ, label: "z" },
          { a: axisY, label: "y" },
          { a: axisX, label: "x" },
        ].map(({ a, label }) => (
          <g key={label}>
            <line
              x1={C}
              y1={C}
              x2={C + a.px * R}
              y2={C + a.py * R}
              stroke="var(--color-muted-foreground)"
              strokeWidth="0.75"
              opacity="0.6"
            />
            <text
              x={C + a.px * R * 1.12}
              y={C + a.py * R * 1.12 + 3}
              textAnchor="middle"
              className="fill-muted-foreground font-mono"
              fontSize="9"
            >
              {label}
            </text>
          </g>
        ))}

        {/* |0> / |1> labels on z axis */}
        <text x={C + axisZ.px * R * 1.12} y={C + axisZ.py * R * 1.12 - 8} textAnchor="middle" className="fill-foreground font-mono" fontSize="9">
          {"|0\u27E9"}
        </text>
        <text x={C - axisZ.px * R * 1.12} y={C - axisZ.py * R * 1.12 + 14} textAnchor="middle" className="fill-foreground font-mono" fontSize="9">
          {"|1\u27E9"}
        </text>

        {/* state vector */}
        {len > 0.01 ? (
          <g>
            <line x1={C} y1={C} x2={tipX} y2={tipY} stroke="var(--color-primary)" strokeWidth="2" />
            <circle cx={tipX} cy={tipY} r="4.5" fill="var(--color-primary)" />
          </g>
        ) : (
          <circle cx={C} cy={C} r="4.5" fill="var(--color-muted-foreground)" />
        )}
      </svg>
      <p className="font-mono text-xs text-foreground">{`q${v.qubit}`}</p>
      <p className="font-mono text-[10px] leading-tight text-muted-foreground">
        {`(${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)})`}
      </p>
      {mixed && (
        <p className="text-[10px] text-chart-4">{`mixed \u2022 purity ${v.purity.toFixed(2)}`}</p>
      )}
    </div>
  )
}

export function BlochSpheres({ vectors }: { vectors: BlochVector[] }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {vectors.map((v) => (
          <BlochSphereSvg key={v.qubit} v={v} />
        ))}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Each sphere shows one qubit&apos;s reduced state. A vector reaching the surface is a pure state; a
        shortened vector means the qubit is entangled with others (mixed reduced state).
      </p>
    </div>
  )
}
