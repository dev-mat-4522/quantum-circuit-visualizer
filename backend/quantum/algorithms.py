"""Preset quantum algorithms expressed as JSON-friendly gate lists.

Each preset returns a dict with:
    name, num_qubits, gates (list of gate dicts), and meta (algorithm info)

Because presets share the same gate vocabulary as the interactive composer,
they can be loaded, displayed, and further edited on the frontend.
Bit convention follows Qiskit (little-endian).
"""

from __future__ import annotations

import math
from typing import Any

from .builder import GateSpec

MAX_QUBITS = 8


class PresetError(ValueError):
    """Raised when preset parameters are invalid."""


# ---------------------------------------------------------------------------
# Deutsch-Jozsa
# ---------------------------------------------------------------------------

def deutsch_jozsa(
    num_input_qubits: int = 3,
    oracle_type: str = "balanced",
    balanced_mask: int | None = None,
    constant_value: int = 0,
) -> dict[str, Any]:
    """Deutsch-Jozsa circuit on `num_input_qubits` input qubits + 1 ancilla.

    oracle_type: "constant" (f(x) = constant_value) or "balanced"
    balanced_mask: bitmask of input qubits wired via CNOT to the ancilla.
        Defaults to all ones. f(x) = parity(x & mask), balanced when mask != 0.
    """
    n = num_input_qubits
    if n < 1 or n + 1 > MAX_QUBITS:
        raise PresetError(f"num_input_qubits must be in [1, {MAX_QUBITS - 1}]")
    if oracle_type not in ("constant", "balanced"):
        raise PresetError("oracle_type must be 'constant' or 'balanced'")
    if balanced_mask is None:
        balanced_mask = (1 << n) - 1
    if oracle_type == "balanced" and not (0 < balanced_mask < (1 << n)):
        raise PresetError(f"balanced_mask must be in [1, {(1 << n) - 1}]")
    if constant_value not in (0, 1):
        raise PresetError("constant_value must be 0 or 1")

    ancilla = n
    gates: list[GateSpec] = []

    # Put the ancilla in |-> so the oracle applies a phase kickback.
    gates.append(GateSpec("x", [ancilla]))
    for q in range(n):
        gates.append(GateSpec("h", [q]))
    gates.append(GateSpec("h", [ancilla]))

    # Oracle U_f: |x>|y> -> |x>|y XOR f(x)>
    if oracle_type == "constant":
        if constant_value == 1:
            gates.append(GateSpec("x", [ancilla]))
        # constant_value == 0: identity, no gates
    else:
        for q in range(n):
            if balanced_mask & (1 << q):
                gates.append(GateSpec("cx", [ancilla], controls=[q]))

    # Interference: H on input register, then measure inputs.
    for q in range(n):
        gates.append(GateSpec("h", [q]))
    for q in range(n):
        gates.append(GateSpec("measure", [q]))

    return {
        "name": "deutsch-jozsa",
        "num_qubits": n + 1,
        "gates": [g.to_dict() for g in gates],
        "meta": {
            "num_input_qubits": n,
            "oracle_type": oracle_type,
            "balanced_mask": balanced_mask if oracle_type == "balanced" else None,
            "constant_value": constant_value if oracle_type == "constant" else None,
            "expected_result": (
                "all-zeros on the input register (constant)"
                if oracle_type == "constant"
                else "at least one 1 on the input register (balanced)"
            ),
        },
    }


# ---------------------------------------------------------------------------
# Grover's search
# ---------------------------------------------------------------------------

def _phase_flip_on_state(n: int, bitstring: str) -> list[GateSpec]:
    """Gates that flip the phase of basis state `bitstring` (Qiskit order:
    leftmost char = qubit n-1)."""
    gates: list[GateSpec] = []
    zero_qubits = [q for q in range(n) if bitstring[n - 1 - q] == "0"]
    for q in zero_qubits:
        gates.append(GateSpec("x", [q]))
    if n == 1:
        gates.append(GateSpec("z", [0]))
    elif n == 2:
        gates.append(GateSpec("cz", [1], controls=[0]))
    else:
        gates.append(GateSpec("mcz", [n - 1], controls=list(range(n - 1))))
    for q in zero_qubits:
        gates.append(GateSpec("x", [q]))
    return gates


def _grover_diffuser(n: int) -> list[GateSpec]:
    """Inversion about the mean: H^n . (phase flip on |0...0>) . H^n."""
    gates: list[GateSpec] = []
    for q in range(n):
        gates.append(GateSpec("h", [q]))
    gates.extend(_phase_flip_on_state(n, "0" * n))
    for q in range(n):
        gates.append(GateSpec("h", [q]))
    return gates


def optimal_grover_iterations(n: int) -> int:
    """floor(pi/4 * sqrt(N)) with a minimum of 1."""
    return max(1, math.floor(math.pi / 4 * math.sqrt(2**n)))


def grover(
    num_qubits: int = 3,
    marked_state: str = "101",
    iterations: int | None = None,
) -> dict[str, Any]:
    """Grover search over `num_qubits` qubits marking basis state `marked_state`.

    marked_state uses Qiskit ordering (leftmost char = highest qubit).
    iterations defaults to the optimal floor(pi/4 * sqrt(N)).
    """
    n = num_qubits
    if n < 2 or n > MAX_QUBITS:
        raise PresetError(f"num_qubits must be in [2, {MAX_QUBITS}]")
    if len(marked_state) != n or any(c not in "01" for c in marked_state):
        raise PresetError(f"marked_state must be a {n}-bit binary string")
    if iterations is None:
        iterations = optimal_grover_iterations(n)
    if iterations < 1 or iterations > 32:
        raise PresetError("iterations must be in [1, 32]")

    gates: list[GateSpec] = []
    for q in range(n):
        gates.append(GateSpec("h", [q]))

    for _ in range(iterations):
        gates.extend(_phase_flip_on_state(n, marked_state))  # oracle
        gates.extend(_grover_diffuser(n))

    for q in range(n):
        gates.append(GateSpec("measure", [q]))

    return {
        "name": "grover",
        "num_qubits": n,
        "gates": [g.to_dict() for g in gates],
        "meta": {
            "marked_state": marked_state,
            "iterations": iterations,
            "optimal_iterations": optimal_grover_iterations(n),
            "search_space": 2**n,
        },
    }


def grover_iteration_snapshots(
    num_qubits: int, marked_state: str, iterations: int
) -> list[dict[str, Any]]:
    """Probability of the marked state after 0..iterations Grover iterations.

    Used by the frontend to chart amplitude amplification.
    """
    from qiskit.quantum_info import Statevector

    from .builder import build_circuit

    n = num_qubits
    snapshots: list[dict[str, Any]] = []
    marked_index = int(marked_state, 2)

    for k in range(iterations + 1):
        gates: list[GateSpec] = [GateSpec("h", [q]) for q in range(n)]
        for _ in range(k):
            gates.extend(_phase_flip_on_state(n, marked_state))
            gates.extend(_grover_diffuser(n))
        qc = build_circuit(n, gates, include_measurements=False)
        sv = Statevector.from_instruction(qc)
        prob = float(abs(sv.data[marked_index]) ** 2)
        snapshots.append({"iteration": k, "marked_probability": prob})

    return snapshots


# ---------------------------------------------------------------------------
# Quantum Fourier Transform
# ---------------------------------------------------------------------------

def qft(num_qubits: int = 3, input_state: str | None = None) -> dict[str, Any]:
    """QFT on `num_qubits` qubits applied to basis state `input_state`.

    input_state uses Qiskit ordering (leftmost char = highest qubit);
    defaults to all zeros. Includes the standard final swap network.
    """
    n = num_qubits
    if n < 1 or n > MAX_QUBITS:
        raise PresetError(f"num_qubits must be in [1, {MAX_QUBITS}]")
    if input_state is None:
        input_state = "0" * n
    if len(input_state) != n or any(c not in "01" for c in input_state):
        raise PresetError(f"input_state must be a {n}-bit binary string")

    gates: list[GateSpec] = []

    # State preparation: X on qubits that should start at |1>.
    for q in range(n):
        if input_state[n - 1 - q] == "1":
            gates.append(GateSpec("x", [q]))

    # QFT: for each qubit (high to low), H then controlled phases.
    for j in range(n - 1, -1, -1):
        gates.append(GateSpec("h", [j]))
        for k in range(j - 1, -1, -1):
            angle = math.pi / (2 ** (j - k))
            gates.append(GateSpec("cp", [j], controls=[k], params=[angle]))

    # Swap network to fix bit-reversal ordering.
    for q in range(n // 2):
        gates.append(GateSpec("swap", [q, n - 1 - q]))

    return {
        "name": "qft",
        "num_qubits": n,
        "gates": [g.to_dict() for g in gates],
        "meta": {
            "input_state": input_state,
            "input_index": int(input_state, 2),
        },
    }
