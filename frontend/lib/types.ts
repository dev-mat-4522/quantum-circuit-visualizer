// Shared types mirroring the backend JSON contracts.
// Bit convention follows Qiskit (little-endian): in a basis label like "011",
// the rightmost character is qubit 0.

export type GateName =
  | 'h'
  | 'x'
  | 'y'
  | 'z'
  | 's'
  | 'sdg'
  | 't'
  | 'tdg'
  | 'p'
  | 'rx'
  | 'ry'
  | 'rz'
  | 'cx'
  | 'cz'
  | 'cp'
  | 'ccx'
  | 'ccz'
  | 'mcx'
  | 'mcz'
  | 'swap'
  | 'measure'

export interface Gate {
  name: GateName
  targets: number[]
  controls?: number[]
  params?: number[]
}

export interface Circuit {
  num_qubits: number
  gates: Gate[]
}

export interface StatevectorEntry {
  basis: string
  real: number
  imag: number
  magnitude: number
  phase: number
  probability: number
}

export interface BlochVector {
  qubit: number
  x: number
  y: number
  z: number
  purity: number
}

export interface SimulationResult {
  num_qubits: number
  statevector: StatevectorEntry[]
  counts: Record<string, number>
  shots: number
  bloch_vectors: BlochVector[]
  depth: number
  total_gates: number
  gate_counts: Record<string, number>
  bit_order: string
  diagram: string
}

export interface IterationSnapshot {
  iteration: number
  marked_probability: number
}

export interface Preset {
  name: string
  num_qubits: number
  gates: Gate[]
  meta: Record<string, unknown> & {
    iteration_snapshots?: IterationSnapshot[]
  }
}

export type AlgorithmId = 'deutsch-jozsa' | 'grover' | 'qft'

export const MAX_QUBITS = 8

/** Gates available in the interactive palette (spec: H, X, Y, Z, CNOT, S, T, measure). */
export const PALETTE_GATES: {
  name: GateName
  label: string
  description: string
  kind: 'single' | 'controlled' | 'measure'
}[] = [
  { name: 'h', label: 'H', description: 'Hadamard - creates superposition', kind: 'single' },
  { name: 'x', label: 'X', description: 'Pauli-X - bit flip (NOT)', kind: 'single' },
  { name: 'y', label: 'Y', description: 'Pauli-Y - bit and phase flip', kind: 'single' },
  { name: 'z', label: 'Z', description: 'Pauli-Z - phase flip', kind: 'single' },
  { name: 's', label: 'S', description: 'S gate - quarter-turn phase (i)', kind: 'single' },
  { name: 't', label: 'T', description: 'T gate - eighth-turn phase', kind: 'single' },
  { name: 'cx', label: 'CX', description: 'CNOT - controlled bit flip', kind: 'controlled' },
  { name: 'cz', label: 'CZ', description: 'Controlled phase flip', kind: 'controlled' },
  { name: 'measure', label: 'M', description: 'Measure qubit in Z basis', kind: 'measure' },
]

export interface PlacedGate extends Gate {
  /** index in the circuit's gate list */
  index: number
  /** layout column assigned by layoutCircuit */
  column: number
}

/**
 * Assign each gate to the earliest column where every wire in its vertical
 * span (min..max involved qubit) is free. Mirrors how circuit diagrams
 * are drawn (IBM Composer style).
 */
export function layoutCircuit(numQubits: number, gates: Gate[]): {
  placed: PlacedGate[]
  numColumns: number
} {
  const nextFree = new Array<number>(numQubits).fill(0)
  const placed: PlacedGate[] = []
  let numColumns = 0

  gates.forEach((gate, index) => {
    const involved = [...gate.targets, ...(gate.controls ?? [])]
    const lo = Math.min(...involved)
    const hi = Math.max(...involved)
    let column = 0
    for (let q = lo; q <= hi; q++) column = Math.max(column, nextFree[q])
    for (let q = lo; q <= hi; q++) nextFree[q] = column + 1
    placed.push({ ...gate, index, column })
    numColumns = Math.max(numColumns, column + 1)
  })

  return { placed, numColumns }
}

/** Format a radian angle as a friendly pi-fraction where possible. */
export function formatAngle(theta: number): string {
  const fractions: [number, string][] = [
    [Math.PI, 'π'],
    [Math.PI / 2, 'π/2'],
    [Math.PI / 4, 'π/4'],
    [Math.PI / 8, 'π/8'],
    [Math.PI / 16, 'π/16'],
    [Math.PI / 32, 'π/32'],
    [Math.PI / 64, 'π/64'],
  ]
  for (const [value, label] of fractions) {
    if (Math.abs(theta - value) < 1e-9) return label
    if (Math.abs(theta + value) < 1e-9) return `-${label}`
  }
  return theta.toFixed(3)
}
