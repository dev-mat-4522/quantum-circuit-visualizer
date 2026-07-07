// Thin client over the FastAPI backend. All routes are served under /api
// by Vercel's service routing.

import type { Circuit, Preset, SimulationResult } from './types'

class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    let detail = res.statusText
    try {
      const data = await res.json()
      detail = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail)
    } catch {
      // keep statusText
    }
    throw new ApiError(detail, res.status)
  }
  return res.json() as Promise<T>
}

export function simulate(circuit: Circuit, shots: number): Promise<SimulationResult> {
  return post<SimulationResult>('/simulate', { ...circuit, shots })
}

export interface DeutschJozsaParams {
  num_input_qubits: number
  oracle_type: 'constant' | 'balanced'
  balanced_mask?: number | null
  constant_value?: number
}

export function loadDeutschJozsa(params: DeutschJozsaParams): Promise<Preset> {
  return post<Preset>('/presets/deutsch-jozsa', params)
}

export interface GroverParams {
  num_qubits: number
  marked_state: string
  iterations?: number | null
}

export function loadGrover(params: GroverParams): Promise<Preset> {
  return post<Preset>('/presets/grover', params)
}

export interface QFTParams {
  num_qubits: number
  input_state?: string | null
}

export function loadQFT(params: QFTParams): Promise<Preset> {
  return post<Preset>('/presets/qft', params)
}
