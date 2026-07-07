"use client"

import { useMemo, useRef, useState, useCallback } from "react"
import type { StatevectorEntry } from "@/lib/types"

/**
 * Q-sphere: each computational basis state with non-negligible amplitude is a
 * node on a sphere. Latitude is set by Hamming weight (|0...0> at north pole,
 * |1...1> at south pole), longitude spreads states evenly within a latitude
 * ring. Node size encodes probability; node color encodes phase.
 */

function phaseColor(phase: number): string {
  // Map phase [-pi, pi] to hue [0, 360)
  const hue = ((phase + Math.PI) / (2 * Math.PI)) * 360
  return `hsl(${hue.toFixed(0)}, 85%, 60%)`
}

function hammingWeight(bits: string): number {
  let w = 0
  for (const c of bits) if (c === "1") w++
  return w
}

interface Node3D {
  x: number
  y: number
  z: number
  prob: number
  phase: number
  basis: string
}

export function QSphere({
  statevector,
  numQubits,
}: {
  statevector: StatevectorEntry[]
  numQubits: number
}) {
  const [rotation, setRotation] = useState({ yaw: -0.5, pitch: 0.35 })
  const dragging = useRef<{ x: number; y: number } | null>(null)

  const nodes = useMemo<Node3D[]>(() => {
    const visible = statevector.filter((e) => e.probability > 1e-6)
    // Group by hamming weight
    const groups = new Map<number, StatevectorEntry[]>()
    for (const e of visible) {
      const w = hammingWeight(e.basis)
      const g = groups.get(w) ?? []
      g.push(e)
      groups.set(w, g)
    }
    const out: Node3D[] = []
    for (const [w, entries] of groups) {
      // latitude: theta from 0 (north) to pi (south)
      const theta = numQubits === 0 ? 0 : (Math.PI * w) / numQubits
      entries.sort((a, b) => (a.basis < b.basis ? -1 : 1))
      entries.forEach((e, i) => {
        const phi = (2 * Math.PI * i) / entries.length
        out.push({
          x: Math.sin(theta) * Math.cos(phi),
          y: Math.cos(theta),
          z: Math.sin(theta) * Math.sin(phi),
          prob: e.probability,
          phase: e.phase,
          basis: e.basis,
        })
      })
    }
    return out
  }, [statevector, numQubits])

  const projected = useMemo(() => {
    const { yaw, pitch } = rotation
    const cy = Math.cos(yaw)
    const sy = Math.sin(yaw)
    const cp = Math.cos(pitch)
    const sp = Math.sin(pitch)
    return nodes
      .map((n) => {
        // rotate around Y (yaw), then X (pitch)
        const x1 = n.x * cy + n.z * sy
        const z1 = -n.x * sy + n.z * cy
        const y2 = n.y * cp - z1 * sp
        const z2 = n.y * sp + z1 * cp
        return { ...n, px: x1, py: -y2, depth: z2 }
      })
      .sort((a, b) => a.depth - b.depth)
  }, [nodes, rotation])

  const onPointerDown = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    dragging.current = { x: e.clientX, y: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }, [])

  const onPointerMove = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging.current) return
    const dx = e.clientX - dragging.current.x
    const dy = e.clientY - dragging.current.y
    dragging.current = { x: e.clientX, y: e.clientY }
    setRotation((r) => ({
      yaw: r.yaw + dx * 0.01,
      pitch: Math.max(-1.4, Math.min(1.4, r.pitch + dy * 0.01)),
    }))
  }, [])

  const onPointerUp = useCallback(() => {
    dragging.current = null
  }, [])

  const R = 120
  const C = 150

  return (
    <div className="flex flex-col items-center gap-2">
      <svg
        viewBox="0 0 300 300"
        className="h-auto w-full max-w-[340px] cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        role="img"
        aria-label="Q-sphere visualization of the quantum state"
      >
        {/* sphere outline */}
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--color-border)" strokeWidth="1" />
        {/* equator ellipse */}
        <ellipse
          cx={C}
          cy={C}
          rx={R}
          ry={R * Math.abs(Math.sin(rotation.pitch))}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth="0.75"
          strokeDasharray="3 3"
        />
        {/* meridian */}
        <ellipse
          cx={C}
          cy={C}
          rx={R * Math.abs(Math.sin(rotation.yaw))}
          ry={R}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth="0.75"
          strokeDasharray="3 3"
        />
        {projected.map((n) => {
          const x = C + n.px * R
          const y = C + n.py * R
          const size = 4 + Math.sqrt(n.prob) * 14
          const behind = n.depth < 0
          return (
            <g key={n.basis} opacity={behind ? 0.35 : 1}>
              <line x1={C} y1={C} x2={x} y2={y} stroke={phaseColor(n.phase)} strokeWidth="1" opacity="0.5" />
              <circle cx={x} cy={y} r={size} fill={phaseColor(n.phase)} />
              <text
                x={x}
                y={y - size - 4}
                textAnchor="middle"
                className="fill-foreground font-mono"
                fontSize="9"
              >
                {`|${n.basis}\u27E9`}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="text-xs text-muted-foreground">Drag to rotate. Size = probability, color = phase.</p>
      {/* phase legend */}
      <div className="flex w-full max-w-[340px] items-center gap-2">
        <span className="font-mono text-[10px] text-muted-foreground">{"-\u03C0"}</span>
        <div
          className="h-2 flex-1 rounded-full"
          style={{
            background:
              "linear-gradient(to right, hsl(0,85%,60%), hsl(90,85%,60%), hsl(180,85%,60%), hsl(270,85%,60%), hsl(360,85%,60%))",
          }}
        />
        <span className="font-mono text-[10px] text-muted-foreground">{"+\u03C0"}</span>
      </div>
    </div>
  )
}
