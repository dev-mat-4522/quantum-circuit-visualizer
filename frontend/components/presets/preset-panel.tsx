"use client"

import { useState } from "react"
import { FlaskConical, Loader2 } from "lucide-react"
import { loadDeutschJozsa, loadGrover, loadQFT } from "@/lib/api"
import type { AlgorithmId, Preset } from "@/lib/types"

const ALGORITHMS: { id: AlgorithmId; label: string; blurb: string }[] = [
  {
    id: "deutsch-jozsa",
    label: "Deutsch\u2013Jozsa",
    blurb: "Decide constant vs. balanced with a single oracle query.",
  },
  {
    id: "grover",
    label: "Grover search",
    blurb: "Amplify a marked state in an unstructured search space.",
  },
  {
    id: "qft",
    label: "QFT",
    blurb: "Quantum Fourier Transform of a basis state.",
  },
]

function isValidBitstring(s: string, n: number): boolean {
  return s.length === n && [...s].every((c) => c === "0" || c === "1")
}

export function PresetPanel({ onLoad }: { onLoad: (preset: Preset) => void }) {
  const [algorithm, setAlgorithm] = useState<AlgorithmId>("grover")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Deutsch-Jozsa params
  const [djInputs, setDjInputs] = useState(3)
  const [djOracle, setDjOracle] = useState<"constant" | "balanced">("balanced")

  // Grover params
  const [groverQubits, setGroverQubits] = useState(3)
  const [markedState, setMarkedState] = useState("101")

  // QFT params
  const [qftQubits, setQftQubits] = useState(3)
  const [qftInput, setQftInput] = useState("001")

  const groverValid = isValidBitstring(markedState, groverQubits)
  const qftValid = isValidBitstring(qftInput, qftQubits)

  const handleLoad = async () => {
    setLoading(true)
    setError(null)
    try {
      let preset: Preset
      if (algorithm === "deutsch-jozsa") {
        preset = await loadDeutschJozsa({ num_input_qubits: djInputs, oracle_type: djOracle })
      } else if (algorithm === "grover") {
        preset = await loadGrover({ num_qubits: groverQubits, marked_state: markedState })
      } else {
        preset = await loadQFT({ num_qubits: qftQubits, input_state: qftInput })
      }
      onLoad(preset)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load preset")
    } finally {
      setLoading(false)
    }
  }

  const setQubitCount = (
    value: number,
    setQubits: (n: number) => void,
    bitstring: string,
    setBitstring: (s: string) => void,
    min: number,
  ) => {
    const n = Math.max(min, Math.min(8, value))
    setQubits(n)
    // Resize the bitstring to match
    if (bitstring.length > n) setBitstring(bitstring.slice(bitstring.length - n))
    else if (bitstring.length < n) setBitstring(bitstring.padStart(n, "0"))
  }

  const canLoad =
    !loading &&
    (algorithm === "deutsch-jozsa" || (algorithm === "grover" && groverValid) || (algorithm === "qft" && qftValid))

  const inputCls =
    "w-full rounded-md border border-border bg-background px-2.5 py-1.5 font-mono text-xs text-foreground outline-none focus:ring-2 focus:ring-ring"
  const labelCls = "text-[10px] uppercase tracking-wider text-muted-foreground"

  return (
    <section aria-label="Algorithm presets" className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <FlaskConical className="size-4 text-primary" aria-hidden="true" />
        <h2 className="text-sm font-semibold text-foreground">Algorithm presets</h2>
      </div>

      <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Algorithm">
        {ALGORITHMS.map((a) => (
          <button
            key={a.id}
            role="radio"
            aria-checked={algorithm === a.id}
            onClick={() => {
              setAlgorithm(a.id)
              setError(null)
            }}
            className={`rounded-lg border px-3 py-2 text-left transition-colors ${
              algorithm === a.id
                ? "border-primary bg-primary/10"
                : "border-border bg-background hover:border-muted-foreground/40"
            }`}
          >
            <span className="block text-xs font-medium text-foreground">{a.label}</span>
            <span className="block text-[11px] leading-relaxed text-muted-foreground">{a.blurb}</span>
          </button>
        ))}
      </div>

      {/* Params */}
      <div className="flex flex-col gap-2.5">
        {algorithm === "deutsch-jozsa" && (
          <>
            <div className="flex flex-col gap-1">
              <label htmlFor="dj-inputs" className={labelCls}>
                Input qubits (1&ndash;7)
              </label>
              <input
                id="dj-inputs"
                type="number"
                min={1}
                max={7}
                value={djInputs}
                onChange={(e) => setDjInputs(Math.max(1, Math.min(7, Number(e.target.value) || 1)))}
                className={inputCls}
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className={labelCls}>Oracle type</span>
              <div className="flex gap-1.5">
                {(["balanced", "constant"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setDjOracle(t)}
                    aria-pressed={djOracle === t}
                    className={`flex-1 rounded-md border px-2 py-1.5 text-xs capitalize transition-colors ${
                      djOracle === t
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {algorithm === "grover" && (
          <>
            <div className="flex flex-col gap-1">
              <label htmlFor="grover-qubits" className={labelCls}>
                Qubits (2&ndash;8)
              </label>
              <input
                id="grover-qubits"
                type="number"
                min={2}
                max={8}
                value={groverQubits}
                onChange={(e) =>
                  setQubitCount(Number(e.target.value) || 2, setGroverQubits, markedState, setMarkedState, 2)
                }
                className={inputCls}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="grover-marked" className={labelCls}>
                Marked state
              </label>
              <input
                id="grover-marked"
                type="text"
                value={markedState}
                onChange={(e) => setMarkedState(e.target.value.replace(/[^01]/g, "").slice(0, groverQubits))}
                aria-invalid={!groverValid}
                className={`${inputCls} ${!groverValid ? "border-destructive" : ""}`}
                placeholder={"0".repeat(groverQubits)}
              />
              {!groverValid && (
                <p className="text-[10px] text-destructive">{`Must be exactly ${groverQubits} bits (0/1).`}</p>
              )}
            </div>
          </>
        )}

        {algorithm === "qft" && (
          <>
            <div className="flex flex-col gap-1">
              <label htmlFor="qft-qubits" className={labelCls}>
                Qubits (1&ndash;8)
              </label>
              <input
                id="qft-qubits"
                type="number"
                min={1}
                max={8}
                value={qftQubits}
                onChange={(e) => setQubitCount(Number(e.target.value) || 1, setQftQubits, qftInput, setQftInput, 1)}
                className={inputCls}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="qft-input" className={labelCls}>
                Input basis state
              </label>
              <input
                id="qft-input"
                type="text"
                value={qftInput}
                onChange={(e) => setQftInput(e.target.value.replace(/[^01]/g, "").slice(0, qftQubits))}
                aria-invalid={!qftValid}
                className={`${inputCls} ${!qftValid ? "border-destructive" : ""}`}
                placeholder={"0".repeat(qftQubits)}
              />
              {!qftValid && (
                <p className="text-[10px] text-destructive">{`Must be exactly ${qftQubits} bits (0/1).`}</p>
              )}
            </div>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive">
          {error}
        </p>
      )}

      <button
        onClick={handleLoad}
        disabled={!canLoad}
        className="flex items-center justify-center gap-2 rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        {loading && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
        Load into composer
      </button>
    </section>
  )
}
