"""Build Qiskit circuits from a JSON-friendly gate list.

Circuit JSON format:
    {
      "num_qubits": 3,
      "gates": [
        {"name": "h", "targets": [0]},
        {"name": "cx", "controls": [0], "targets": [1]},
        {"name": "cp", "controls": [0], "targets": [1], "params": [1.5707963]},
        {"name": "measure", "targets": [2]}
      ]
    }

Gate names are lowercase. Ordering in the list is the time ordering.
Bit convention follows Qiskit (little-endian): basis label "q_{n-1} ... q_1 q_0".
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from qiskit import QuantumCircuit

SINGLE_QUBIT_GATES = {"h", "x", "y", "z", "s", "sdg", "t", "tdg"}
PARAM_SINGLE_GATES = {"p", "rx", "ry", "rz"}  # one angle parameter
CONTROLLED_GATES = {"cx", "cz"}  # one control, one target
PARAM_CONTROLLED_GATES = {"cp"}  # one control, one target, one angle
MULTI_CONTROLLED_GATES = {"ccx", "ccz", "mcx", "mcz"}  # >= 2 controls
SUPPORTED_GATES = (
    SINGLE_QUBIT_GATES
    | PARAM_SINGLE_GATES
    | CONTROLLED_GATES
    | PARAM_CONTROLLED_GATES
    | MULTI_CONTROLLED_GATES
    | {"swap", "measure"}
)

MAX_QUBITS = 8


class CircuitValidationError(ValueError):
    """Raised when a circuit spec is malformed."""


@dataclass
class GateSpec:
    name: str
    targets: list[int]
    controls: list[int] = field(default_factory=list)
    params: list[float] = field(default_factory=list)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "GateSpec":
        return cls(
            name=str(data.get("name", "")).lower(),
            targets=list(data.get("targets", [])),
            controls=list(data.get("controls", [])),
            params=[float(p) for p in data.get("params", [])],
        )

    def to_dict(self) -> dict[str, Any]:
        out: dict[str, Any] = {"name": self.name, "targets": self.targets}
        if self.controls:
            out["controls"] = self.controls
        if self.params:
            out["params"] = self.params
        return out


def validate_circuit_spec(num_qubits: int, gates: list[GateSpec]) -> None:
    if not isinstance(num_qubits, int) or num_qubits < 1:
        raise CircuitValidationError("num_qubits must be a positive integer")
    if num_qubits > MAX_QUBITS:
        raise CircuitValidationError(f"num_qubits must be <= {MAX_QUBITS}")

    for i, gate in enumerate(gates):
        if gate.name not in SUPPORTED_GATES:
            raise CircuitValidationError(f"gate {i}: unsupported gate '{gate.name}'")
        all_qubits = gate.targets + gate.controls
        if not all_qubits:
            raise CircuitValidationError(f"gate {i}: no qubits specified")
        for q in all_qubits:
            if not isinstance(q, int) or q < 0 or q >= num_qubits:
                raise CircuitValidationError(
                    f"gate {i}: qubit index {q} out of range [0, {num_qubits})"
                )
        if len(set(all_qubits)) != len(all_qubits):
            raise CircuitValidationError(f"gate {i}: duplicate qubit indices")

        name = gate.name
        if name in SINGLE_QUBIT_GATES or name == "measure":
            if len(gate.targets) != 1 or gate.controls:
                raise CircuitValidationError(
                    f"gate {i}: '{name}' takes one target and no controls"
                )
        elif name in PARAM_SINGLE_GATES:
            if len(gate.targets) != 1 or gate.controls or len(gate.params) != 1:
                raise CircuitValidationError(
                    f"gate {i}: '{name}' takes one target, no controls, one angle"
                )
        elif name in CONTROLLED_GATES:
            if len(gate.targets) != 1 or len(gate.controls) != 1:
                raise CircuitValidationError(
                    f"gate {i}: '{name}' takes one control and one target"
                )
        elif name in PARAM_CONTROLLED_GATES:
            if len(gate.targets) != 1 or len(gate.controls) != 1 or len(gate.params) != 1:
                raise CircuitValidationError(
                    f"gate {i}: '{name}' takes one control, one target, one angle"
                )
        elif name in ("ccx", "ccz"):
            if len(gate.targets) != 1 or len(gate.controls) != 2:
                raise CircuitValidationError(
                    f"gate {i}: '{name}' takes two controls and one target"
                )
        elif name in ("mcx", "mcz"):
            if len(gate.targets) != 1 or len(gate.controls) < 1:
                raise CircuitValidationError(
                    f"gate {i}: '{name}' takes >=1 controls and one target"
                )
        elif name == "swap":
            if len(gate.targets) != 2 or gate.controls:
                raise CircuitValidationError(
                    f"gate {i}: 'swap' takes two targets and no controls"
                )


def build_circuit(
    num_qubits: int,
    gates: list[GateSpec],
    include_measurements: bool = True,
) -> QuantumCircuit:
    """Build a QuantumCircuit from validated gate specs.

    If include_measurements is False, measure gates are skipped (useful for
    exact statevector simulation).
    """
    import math

    validate_circuit_spec(num_qubits, gates)

    has_measure = any(g.name == "measure" for g in gates)
    if include_measurements and has_measure:
        qc = QuantumCircuit(num_qubits, num_qubits)
    else:
        qc = QuantumCircuit(num_qubits)

    for gate in gates:
        name = gate.name
        if name == "measure":
            if include_measurements:
                qc.measure(gate.targets[0], gate.targets[0])
        elif name in SINGLE_QUBIT_GATES:
            getattr(qc, name)(gate.targets[0])
        elif name in PARAM_SINGLE_GATES:
            getattr(qc, name)(gate.params[0], gate.targets[0])
        elif name in CONTROLLED_GATES:
            getattr(qc, name)(gate.controls[0], gate.targets[0])
        elif name == "cp":
            qc.cp(gate.params[0], gate.controls[0], gate.targets[0])
        elif name in ("ccx", "mcx"):
            qc.mcx(gate.controls, gate.targets[0])
        elif name in ("ccz", "mcz"):
            qc.mcp(math.pi, gate.controls, gate.targets[0])
        elif name == "swap":
            qc.swap(gate.targets[0], gate.targets[1])

    return qc


def parse_gates(raw_gates: list[dict[str, Any]]) -> list[GateSpec]:
    return [GateSpec.from_dict(g) for g in raw_gates]
