'use client'

import { layoutCircuit, formatAngle, type Gate } from '@/lib/types'

const COL_W = 52
const ROW_H = 52
const LABEL_W = 56
const BOX = 34
const PAD_RIGHT = 72

// Solid SVG colors matching the theme (SVG can't use CSS var tokens for fill reliably here).
const C = {
  wire: 'oklch(0.38 0.02 250)',
  boxDefault: 'oklch(0.26 0.018 250)',
  boxBorder: 'oklch(0.4 0.02 250)',
  cyan: 'oklch(0.8 0.13 210)',
  cyanDark: 'oklch(0.16 0.015 250)',
  amber: 'oklch(0.78 0.14 75)',
  text: 'oklch(0.93 0.01 240)',
  muted: 'oklch(0.66 0.014 245)',
}

function gateFill(name: string): { fill: string; text: string } {
  if (name === 'h') return { fill: C.cyan, text: C.cyanDark }
  if (name === 's' || name === 't' || name === 'sdg' || name === 'tdg' || name === 'p' || name === 'cp')
    return { fill: C.amber, text: C.cyanDark }
  if (name === 'measure') return { fill: C.boxDefault, text: C.muted }
  return { fill: C.boxDefault, text: C.text }
}

function gateLabel(name: string): string {
  const labels: Record<string, string> = {
    h: 'H', x: 'X', y: 'Y', z: 'Z', s: 'S', t: 'T',
    sdg: 'S†', tdg: 'T†', p: 'P', cp: 'P',
    cx: 'X', cz: 'Z', ccx: 'X', ccz: 'Z', mcx: 'X', mcz: 'Z',
    rx: 'Rx', ry: 'Ry', rz: 'Rz',
  }
  return labels[name] ?? name.toUpperCase()
}

interface CircuitCanvasProps {
  numQubits: number
  gates: Gate[]
  pendingControl: number | null
  placementActive: boolean
  onWireClick: (qubit: number) => void
  onGateRemove: (index: number) => void
}

export function CircuitCanvas({
  numQubits,
  gates,
  pendingControl,
  placementActive,
  onWireClick,
  onGateRemove,
}: CircuitCanvasProps) {
  const { placed, numColumns } = layoutCircuit(numQubits, gates)
  const width = LABEL_W + Math.max(numColumns, 6) * COL_W + PAD_RIGHT
  const height = numQubits * ROW_H + 16

  const cx = (col: number) => LABEL_W + col * COL_W + COL_W / 2
  const cy = (q: number) => q * ROW_H + ROW_H / 2 + 8

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card">
      <svg
        width={width}
        height={height}
        role="img"
        aria-label={`Quantum circuit with ${numQubits} qubits and ${gates.length} gates`}
        className="block min-w-full"
      >
        {/* Wires + labels + click strips */}
        {Array.from({ length: numQubits }, (_, q) => (
          <g key={`wire-${q}`}>
            <text
              x={12}
              y={cy(q) + 4}
              fontSize={13}
              fontFamily="var(--font-mono, monospace)"
              fill={pendingControl === q ? C.cyan : C.muted}
            >
              {`q${q}`}
            </text>
            <line x1={LABEL_W - 8} y1={cy(q)} x2={width - 12} y2={cy(q)} stroke={C.wire} strokeWidth={1.5} />
            <rect
              x={LABEL_W - 8}
              y={cy(q) - ROW_H / 2}
              width={width - LABEL_W - 4}
              height={ROW_H}
              fill="transparent"
              style={{ cursor: placementActive ? 'copy' : 'default' }}
              onClick={() => onWireClick(q)}
            />
            {pendingControl === q && (
              <circle cx={cx(numColumns)} cy={cy(q)} r={5} fill={C.cyan} opacity={0.9} />
            )}
          </g>
        ))}

        {/* Gates */}
        {placed.map((gate) => {
          const col = gate.column
          const x = cx(col)
          const remove = (e: React.MouseEvent) => {
            e.stopPropagation()
            onGateRemove(gate.index)
          }

          if (gate.name === 'swap') {
            const [a, b] = gate.targets
            return (
              <g key={gate.index} onClick={remove} style={{ cursor: 'pointer' }}>
                <line x1={x} y1={cy(a)} x2={x} y2={cy(b)} stroke={C.text} strokeWidth={1.5} />
                {[a, b].map((q) => (
                  <g key={q}>
                    <line x1={x - 7} y1={cy(q) - 7} x2={x + 7} y2={cy(q) + 7} stroke={C.text} strokeWidth={2} />
                    <line x1={x - 7} y1={cy(q) + 7} x2={x + 7} y2={cy(q) - 7} stroke={C.text} strokeWidth={2} />
                  </g>
                ))}
              </g>
            )
          }

          if (gate.name === 'measure') {
            const q = gate.targets[0]
            const { fill } = gateFill('measure')
            return (
              <g key={gate.index} onClick={remove} style={{ cursor: 'pointer' }}>
                <rect x={x - BOX / 2} y={cy(q) - BOX / 2} width={BOX} height={BOX} rx={4} fill={fill} stroke={C.boxBorder} />
                <path
                  d={`M ${x - 9} ${cy(q) + 6} A 9 9 0 0 1 ${x + 9} ${cy(q) + 6}`}
                  fill="none"
                  stroke={C.muted}
                  strokeWidth={1.5}
                />
                <line x1={x} y1={cy(q) + 6} x2={x + 7} y2={cy(q) - 6} stroke={C.muted} strokeWidth={1.5} />
              </g>
            )
          }

          const controls = gate.controls ?? []
          const target = gate.targets[0]
          const { fill, text } = gateFill(gate.name)
          const isCzLike = gate.name === 'cz' || gate.name === 'ccz' || gate.name === 'mcz'

          return (
            <g key={gate.index} onClick={remove} style={{ cursor: 'pointer' }}>
              {controls.length > 0 && (
                <line
                  x1={x}
                  y1={cy(Math.min(...controls, target))}
                  x2={x}
                  y2={cy(Math.max(...controls, target))}
                  stroke={C.cyan}
                  strokeWidth={1.5}
                />
              )}
              {controls.map((q) => (
                <circle key={q} cx={x} cy={cy(q)} r={5} fill={C.cyan} />
              ))}
              {gate.name === 'cx' || gate.name === 'ccx' || gate.name === 'mcx' ? (
                <g>
                  <circle cx={x} cy={cy(target)} r={13} fill="none" stroke={C.cyan} strokeWidth={1.5} />
                  <line x1={x} y1={cy(target) - 13} x2={x} y2={cy(target) + 13} stroke={C.cyan} strokeWidth={1.5} />
                  <line x1={x - 13} y1={cy(target)} x2={x + 13} y2={cy(target)} stroke={C.cyan} strokeWidth={1.5} />
                </g>
              ) : isCzLike ? (
                <circle cx={x} cy={cy(target)} r={5} fill={C.cyan} />
              ) : (
                <g>
                  <rect
                    x={x - BOX / 2}
                    y={cy(target) - BOX / 2}
                    width={BOX}
                    height={BOX}
                    rx={4}
                    fill={fill}
                    stroke={controls.length ? C.cyan : C.boxBorder}
                  />
                  <text
                    x={x}
                    y={cy(target) + (gate.params?.length ? 1 : 5)}
                    fontSize={13}
                    fontWeight={700}
                    textAnchor="middle"
                    fontFamily="var(--font-mono, monospace)"
                    fill={text}
                  >
                    {gateLabel(gate.name)}
                  </text>
                  {gate.params && gate.params.length > 0 && (
                    <text
                      x={x}
                      y={cy(target) + 12}
                      fontSize={8}
                      textAnchor="middle"
                      fontFamily="var(--font-mono, monospace)"
                      fill={text}
                    >
                      {formatAngle(gate.params[0])}
                    </text>
                  )}
                </g>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
