"""Simulate circuits with Qiskit Aer and produce JSON-friendly results.

Everything runs locally on the Aer simulator - no IBM Quantum credentials.
Bit convention follows Qiskit (little-endian): in a basis label like "011",
the rightmost character is qubit 0.
"""

from __future__ import annotations

import cmath
from typing import Any

import numpy as np
from qiskit import transpile
from qiskit.quantum_info import DensityMatrix, Statevector, partial_trace
from qiskit_aer import AerSimulator

from .builder import GateSpec, build_circuit

DEFAULT_SHOTS = 1024
MAX_SHOTS = 100_000

_simulator = AerSimulator()


def simulate_circuit(
    num_qubits: int,
    gates: list[GateSpec],
    shots: int = DEFAULT_SHOTS,
) -> dict[str, Any]:
    """Run exact statevector + sampled-shot simulation and summarize results."""
    shots = max(1, min(int(shots), MAX_SHOTS))

    # --- Exact statevector (measurements stripped) --------------------------
    sv_circuit = build_circuit(num_qubits, gates, include_measurements=False)
    statevector = Statevector.from_instruction(sv_circuit)
    amplitudes = statevector.data

    sv_entries = []
    for index, amp in enumerate(amplitudes):
        magnitude = float(abs(amp))
        sv_entries.append(
            {
                "basis": format(index, f"0{num_qubits}b"),
                "real": float(amp.real),
                "imag": float(amp.imag),
                "magnitude": magnitude,
                "phase": float(cmath.phase(amp)) if magnitude > 1e-12 else 0.0,
                "probability": magnitude**2,
            }
        )

    # --- Per-qubit Bloch vectors (from reduced density matrices) ------------
    bloch_vectors = []
    dm = DensityMatrix(statevector)
    pauli_x = np.array([[0, 1], [1, 0]], dtype=complex)
    pauli_y = np.array([[0, -1j], [1j, 0]], dtype=complex)
    pauli_z = np.array([[1, 0], [0, -1]], dtype=complex)
    for q in range(num_qubits):
        reduced = partial_trace(dm, [i for i in range(num_qubits) if i != q])
        rho = np.asarray(reduced.data)
        x = float(np.real(np.trace(rho @ pauli_x)))
        y = float(np.real(np.trace(rho @ pauli_y)))
        z = float(np.real(np.trace(rho @ pauli_z)))
        purity = float(np.real(np.trace(rho @ rho)))
        bloch_vectors.append({"qubit": q, "x": x, "y": y, "z": z, "purity": purity})

    # --- Sampled shots on Aer ------------------------------------------------
    meas_circuit = build_circuit(num_qubits, gates, include_measurements=True)
    if meas_circuit.num_clbits == 0:
        meas_circuit.measure_all()
    compiled = transpile(meas_circuit, _simulator)
    job = _simulator.run(compiled, shots=shots)
    raw_counts = job.result().get_counts()
    counts = {key.replace(" ", ""): int(val) for key, val in raw_counts.items()}

    # --- Circuit stats -------------------------------------------------------
    gate_counts: dict[str, int] = {}
    for gate in gates:
        if gate.name != "measure":
            gate_counts[gate.name] = gate_counts.get(gate.name, 0) + 1

    return {
        "num_qubits": num_qubits,
        "statevector": sv_entries,
        "counts": counts,
        "shots": shots,
        "bloch_vectors": bloch_vectors,
        "depth": sv_circuit.depth(),
        "total_gates": sum(gate_counts.values()),
        "gate_counts": gate_counts,
        "bit_order": "little-endian (rightmost bit is qubit 0, Qiskit convention)",
    }


def circuit_diagram_text(num_qubits: int, gates: list[GateSpec]) -> str:
    """ASCII circuit diagram via Qiskit's text drawer."""
    qc = build_circuit(num_qubits, gates, include_measurements=True)
    return str(qc.draw(output="text", fold=120))
