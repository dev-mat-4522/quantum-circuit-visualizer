import type { Metadata } from "next"
import { Math } from "@/components/rulebook/math"

export const metadata: Metadata = {
  title: "Rulebook | Quantum Circuit Visualizer",
  description:
    "A concise reference for qubits, quantum gates, measurement, entanglement, and the Deutsch-Jozsa, Grover, and QFT algorithms.",
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-16">
      <h2 id={`${id}-heading`} className="mb-3 text-lg font-semibold text-foreground text-balance">
        {title}
      </h2>
      <div className="flex flex-col gap-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  )
}

function GateRow({ name, symbol, action }: { name: string; symbol: string; action: React.ReactNode }) {
  return (
    <tr className="border-b border-border last:border-0">
      <td className="py-2 pr-4 font-mono text-xs text-foreground">{symbol}</td>
      <td className="py-2 pr-4 text-xs text-foreground">{name}</td>
      <td className="py-2 text-xs">{action}</td>
    </tr>
  )
}

const TOC = [
  { id: "qubits", label: "Qubits & superposition" },
  { id: "gates", label: "Quantum gates" },
  { id: "measurement", label: "Measurement" },
  { id: "entanglement", label: "Entanglement" },
  { id: "deutsch-jozsa", label: "Deutsch\u2013Jozsa" },
  { id: "grover", label: "Grover search" },
  { id: "qft", label: "Quantum Fourier Transform" },
  { id: "conventions", label: "Bit-ordering conventions" },
]

export default function RulebookPage() {
  return (
    <main className="mx-auto flex max-w-6xl gap-8 px-4 py-8 md:px-6">
      {/* Table of contents */}
      <nav aria-label="Rulebook sections" className="sticky top-20 hidden h-fit w-52 shrink-0 lg:block">
        <p className="mb-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">On this page</p>
        <ul className="flex flex-col gap-1">
          {TOC.map((t) => (
            <li key={t.id}>
              <a
                href={`#${t.id}`}
                className="block rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <article className="flex min-w-0 flex-1 flex-col gap-10">
        <header>
          <h1 className="text-2xl font-semibold text-foreground text-balance">The Rulebook</h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Everything you need to read the circuits and visualizations in this app: how qubits work, what each gate
            does, and how the three preset algorithms achieve their quantum advantage.
          </p>
        </header>

        <Section id="qubits" title="Qubits & superposition">
          <p>
            A classical bit is either 0 or 1. A qubit lives in a two-dimensional complex vector space with basis states{" "}
            <Math tex="|0\rangle" /> and <Math tex="|1\rangle" />. Its general state is a superposition:
          </p>
          <Math block tex="|\psi\rangle = \alpha|0\rangle + \beta|1\rangle, \qquad |\alpha|^2 + |\beta|^2 = 1" />
          <p>
            The complex numbers <Math tex="\alpha" /> and <Math tex="\beta" /> are amplitudes. Their squared magnitudes
            are measurement probabilities, and their relative phase is invisible to a single measurement but drives
            interference &mdash; the engine behind every quantum algorithm. A single qubit&apos;s state maps onto the
            surface of the Bloch sphere:
          </p>
          <Math block tex="|\psi\rangle = \cos\tfrac{\theta}{2}|0\rangle + e^{i\varphi}\sin\tfrac{\theta}{2}|1\rangle" />
          <p>
            An <Math tex="n" />
            -qubit register spans <Math tex="2^n" /> basis states simultaneously. That exponential state space is why
            the visualizer caps circuits at 8 qubits (256 amplitudes) &mdash; and why simulating large quantum systems
            classically is hard.
          </p>
        </Section>

        <Section id="gates" title="Quantum gates">
          <p>
            Gates are unitary matrices: they rotate the state vector without losing information, so every gate is
            reversible. The palette gates:
          </p>
          <div className="overflow-x-auto rounded-lg border border-border bg-card p-4">
            <table className="w-full min-w-[480px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border">
                  <th className="pb-2 pr-4 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    Symbol
                  </th>
                  <th className="pb-2 pr-4 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    Name
                  </th>
                  <th className="pb-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                <GateRow
                  symbol="H"
                  name="Hadamard"
                  action={
                    <>
                      Creates equal superposition: <Math tex="|0\rangle \mapsto \tfrac{1}{\sqrt2}(|0\rangle + |1\rangle)" />
                    </>
                  }
                />
                <GateRow
                  symbol="X"
                  name="Pauli-X"
                  action={
                    <>
                      Bit flip (quantum NOT): <Math tex="|0\rangle \leftrightarrow |1\rangle" />
                    </>
                  }
                />
                <GateRow
                  symbol="Y"
                  name="Pauli-Y"
                  action={
                    <>
                      Bit flip and phase flip combined: <Math tex="Y = iXZ" />
                    </>
                  }
                />
                <GateRow
                  symbol="Z"
                  name="Pauli-Z"
                  action={
                    <>
                      Phase flip: <Math tex="|1\rangle \mapsto -|1\rangle" />, leaves <Math tex="|0\rangle" /> alone
                    </>
                  }
                />
                <GateRow
                  symbol="S"
                  name="Phase"
                  action={
                    <>
                      Quarter turn: <Math tex="|1\rangle \mapsto i|1\rangle" /> (<Math tex="S = \sqrt{Z}" />)
                    </>
                  }
                />
                <GateRow
                  symbol="T"
                  name="T gate"
                  action={
                    <>
                      Eighth turn: <Math tex="|1\rangle \mapsto e^{i\pi/4}|1\rangle" /> (<Math tex="T = \sqrt{S}" />)
                    </>
                  }
                />
                <GateRow
                  symbol="CX"
                  name="CNOT"
                  action={
                    <>
                      Flips the target iff the control is <Math tex="|1\rangle" />; the entangling workhorse
                    </>
                  }
                />
                <GateRow
                  symbol="CZ"
                  name="Controlled-Z"
                  action={
                    <>
                      Applies <Math tex="Z" /> to the target iff the control is <Math tex="|1\rangle" />; symmetric
                      between the two qubits
                    </>
                  }
                />
                <GateRow symbol="M" name="Measure" action={<>Collapses a qubit to 0 or 1 in the computational basis</>} />
              </tbody>
            </table>
          </div>
          <p>
            Presets additionally use controlled-phase <Math tex="CP(\theta)" /> rotations (QFT), SWAP, and
            multi-controlled Z gates (Grover), all built from the same principles.
          </p>
        </Section>

        <Section id="measurement" title="Measurement">
          <p>
            Measuring a qubit in the computational basis yields outcome <Math tex="k \in \{0, 1\}" /> with probability{" "}
            <Math tex="P(k) = |\langle k|\psi\rangle|^2" /> (the Born rule), and the state collapses onto the observed
            outcome. Measurement is the only non-reversible operation in the circuit model.
          </p>
          <p>
            That is why the app shows two views side by side: the <em>Amplitudes</em> and <em>Q-sphere</em> tabs show
            the exact statevector before measurement, while the <em>Histogram</em> tab shows sampled shot counts from
            the Aer simulator next to the exact distribution. With more shots, the histogram converges to the exact
            probabilities.
          </p>
        </Section>

        <Section id="entanglement" title="Entanglement">
          <p>
            Some multi-qubit states cannot be written as a product of single-qubit states. The default circuit in the
            composer (H then CNOT) creates the Bell state:
          </p>
          <Math block tex="|\Phi^+\rangle = \tfrac{1}{\sqrt2}\left(|00\rangle + |11\rangle\right)" />
          <p>
            Measuring either qubit instantly determines the other, and neither qubit alone carries a definite state.
            On the <em>Bloch</em> tab this shows up as vectors collapsed to the center of the sphere: each qubit&apos;s
            reduced state is maximally mixed (purity <Math tex="1/2" />
            ), even though the joint state is pure.
          </p>
        </Section>

        <Section id="deutsch-jozsa" title="Deutsch–Jozsa: constant or balanced in one query">
          <p>
            You are given a black-box function <Math tex="f: \{0,1\}^n \to \{0,1\}" /> promised to be either{" "}
            <em>constant</em> (same output for every input) or <em>balanced</em> (outputs 0 for exactly half the
            inputs). Classically, the worst case takes <Math tex="2^{n-1} + 1" /> queries. Deutsch&ndash;Jozsa decides
            with <strong>one</strong>.
          </p>
          <p>
            The trick is phase kickback. With the ancilla prepared in <Math tex="|-\rangle" />, the oracle{" "}
            <Math tex="U_f|x\rangle|y\rangle = |x\rangle|y \oplus f(x)\rangle" /> writes <Math tex="f" /> into phases:
          </p>
          <Math block tex="U_f\,|x\rangle|-\rangle = (-1)^{f(x)}\,|x\rangle|-\rangle" />
          <p>
            Hadamards spread the input register over all <Math tex="2^n" /> states, the oracle stamps each with{" "}
            <Math tex="(-1)^{f(x)}" />, and a final layer of Hadamards interferes everything. The amplitude of the
            all-zeros outcome ends up as:
          </p>
          <Math block tex="\frac{1}{2^n}\sum_{x} (-1)^{f(x)} = \begin{cases} \pm 1 & f \text{ constant} \\ 0 & f \text{ balanced} \end{cases}" />
          <p>
            So: measure all zeros <Math tex="\Rightarrow" /> constant; anything else <Math tex="\Rightarrow" />{" "}
            balanced. Load the preset with both oracle types and watch the histogram flip between a single{" "}
            <span className="font-mono">{"|00\u20260\u27E9"}</span> spike and a distribution that never includes it.
          </p>
        </Section>

        <Section id="grover" title="Grover search: quadratic speedup">
          <p>
            Find the single marked item among <Math tex="N = 2^n" /> unstructured possibilities. Classical search
            needs <Math tex="O(N)" /> checks; Grover needs about <Math tex="\tfrac{\pi}{4}\sqrt{N}" />.
          </p>
          <p>Each iteration applies two reflections to the uniform superposition:</p>
          <ol className="list-inside list-decimal space-y-1">
            <li>
              <strong className="text-foreground">Oracle</strong> &mdash; flips the phase of the marked state:{" "}
              <Math tex="|w\rangle \mapsto -|w\rangle" />
            </li>
            <li>
              <strong className="text-foreground">Diffuser</strong> &mdash; reflects all amplitudes about their mean
              (&ldquo;inversion about the average&rdquo;)
            </li>
          </ol>
          <p>
            Geometrically, each round rotates the state by <Math tex="2\arcsin(1/\sqrt{N})" /> toward the marked
            state. After <Math tex="k" /> iterations the success probability is:
          </p>
          <Math block tex="P(k) = \sin^2\!\left((2k+1)\,\arcsin\tfrac{1}{\sqrt{N}}\right)" />
          <p>
            The optimal stopping point is <Math tex="k^* = \lfloor \tfrac{\pi}{4}\sqrt{N} \rfloor" /> &mdash; iterate
            further and the probability <em>decreases</em> (overshooting). The preset charts{" "}
            <Math tex="P(\text{marked})" /> after every iteration so you can watch the amplification curve rise, and
            the Q-sphere shows one node growing as the rest shrink.
          </p>
        </Section>

        <Section id="qft" title="Quantum Fourier Transform">
          <p>
            The QFT is the quantum analogue of the discrete Fourier transform, mapping each basis state to a uniform
            superposition with linearly increasing phases:
          </p>
          <Math block tex="\text{QFT}\,|x\rangle = \frac{1}{\sqrt{N}} \sum_{k=0}^{N-1} e^{2\pi i \, xk / N}\,|k\rangle" />
          <p>
            The circuit needs only <Math tex="O(n^2)" /> gates &mdash; a Hadamard plus controlled-phase rotations{" "}
            <Math tex="CP(\pi/2^m)" /> per qubit, and a final swap network to undo bit reversal &mdash; versus{" "}
            <Math tex="O(n 2^n)" /> for the classical FFT on the full vector. It is the core subroutine of Shor&apos;s
            factoring algorithm and quantum phase estimation.
          </p>
          <p>
            Try the preset with different input states: every outcome stays equally likely (flat histogram), but the{" "}
            <em>Amplitudes</em> tab reveals the phase winding &mdash; input <Math tex="|x\rangle" /> produces phases
            that advance by <Math tex="2\pi x / N" /> per basis-state step. The information is entirely in the phases,
            which is exactly what phase estimation exploits.
          </p>
        </Section>

        <Section id="conventions" title="Bit-ordering conventions">
          <p>
            This app follows Qiskit&apos;s little-endian convention: in a basis label like{" "}
            <span className="font-mono text-foreground">{"|011\u27E9"}</span>, the <em>rightmost</em> character is
            qubit 0 (the top wire in the composer). The state above therefore has <Math tex="q_0 = 1" />,{" "}
            <Math tex="q_1 = 1" />, and <Math tex="q_2 = 0" />. Preset parameters like Grover&apos;s marked state use
            the same ordering.
          </p>
        </Section>
      </article>
    </main>
  )
}
