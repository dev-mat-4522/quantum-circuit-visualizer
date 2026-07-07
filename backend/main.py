"""Quantum Circuit Visualizer API.

FastAPI layer over the Qiskit circuit builder, algorithm presets, and Aer
simulator. Routes are defined without the /api prefix - Vercel strips the
routePrefix before forwarding.
"""

from __future__ import annotations

from typing import Any

import fastapi
import fastapi.middleware.cors
from pydantic import BaseModel, Field

from quantum.algorithms import (
    PresetError,
    deutsch_jozsa,
    grover,
    grover_iteration_snapshots,
    optimal_grover_iterations,
    qft,
)
from quantum.builder import (
    MAX_QUBITS,
    CircuitValidationError,
    parse_gates,
)
from quantum.simulate import DEFAULT_SHOTS, circuit_diagram_text, simulate_circuit

app = fastapi.FastAPI(title="Quantum Circuit Visualizer API")

app.add_middleware(
    fastapi.middleware.cors.CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request models
# ---------------------------------------------------------------------------

class GateModel(BaseModel):
    name: str
    targets: list[int]
    controls: list[int] = Field(default_factory=list)
    params: list[float] = Field(default_factory=list)


class CircuitModel(BaseModel):
    num_qubits: int = Field(ge=1, le=MAX_QUBITS)
    gates: list[GateModel] = Field(default_factory=list)


class SimulateRequest(CircuitModel):
    shots: int = Field(default=DEFAULT_SHOTS, ge=1, le=100_000)


class DeutschJozsaRequest(BaseModel):
    num_input_qubits: int = Field(default=3, ge=1, le=MAX_QUBITS - 1)
    oracle_type: str = "balanced"
    balanced_mask: int | None = None
    constant_value: int = 0


class GroverRequest(BaseModel):
    num_qubits: int = Field(default=3, ge=2, le=MAX_QUBITS)
    marked_state: str = "101"
    iterations: int | None = None


class QFTRequest(BaseModel):
    num_qubits: int = Field(default=3, ge=1, le=MAX_QUBITS)
    input_state: str | None = None


def _gates_from_models(gates: list[GateModel]):
    return parse_gates([g.model_dump() for g in gates])


def _bad_request(exc: Exception) -> fastapi.HTTPException:
    return fastapi.HTTPException(status_code=422, detail=str(exc))


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "simulator": "qiskit-aer"}


@app.post("/api/simulate")
async def simulate(req: SimulateRequest) -> dict[str, Any]:
    """Run statevector + sampled-shot simulation of an arbitrary circuit."""
    try:
        gates = _gates_from_models(req.gates)
        result = simulate_circuit(req.num_qubits, gates, shots=req.shots)
        result["diagram"] = circuit_diagram_text(req.num_qubits, gates)
        return result
    except (CircuitValidationError, PresetError) as exc:
        raise _bad_request(exc)


@app.post("/api/presets/deutsch-jozsa")
async def preset_deutsch_jozsa(req: DeutschJozsaRequest) -> dict[str, Any]:
    """Deutsch-Jozsa circuit with a constant or balanced oracle."""
    try:
        return deutsch_jozsa(
            num_input_qubits=req.num_input_qubits,
            oracle_type=req.oracle_type,
            balanced_mask=req.balanced_mask,
            constant_value=req.constant_value,
        )
    except PresetError as exc:
        raise _bad_request(exc)


@app.post("/api/presets/grover")
async def preset_grover(req: GroverRequest) -> dict[str, Any]:
    """Grover search circuit; also returns per-iteration amplification data."""
    try:
        preset = grover(
            num_qubits=req.num_qubits,
            marked_state=req.marked_state,
            iterations=req.iterations,
        )
        preset["meta"]["iteration_snapshots"] = grover_iteration_snapshots(
            req.num_qubits,
            req.marked_state,
            preset["meta"]["iterations"],
        )
        return preset
    except PresetError as exc:
        raise _bad_request(exc)


@app.post("/api/presets/qft")
async def preset_qft(req: QFTRequest) -> dict[str, Any]:
    """Quantum Fourier Transform circuit for a chosen basis input state."""
    try:
        return qft(num_qubits=req.num_qubits, input_state=req.input_state)
    except PresetError as exc:
        raise _bad_request(exc)


@app.get("/api/presets/grover/optimal-iterations")
async def grover_optimal(num_qubits: int) -> dict[str, int]:
    if num_qubits < 2 or num_qubits > MAX_QUBITS:
        raise _bad_request(ValueError(f"num_qubits must be in [2, {MAX_QUBITS}]"))
    return {"optimal_iterations": optimal_grover_iterations(num_qubits)}
