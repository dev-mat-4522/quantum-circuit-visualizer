"""Unit tests for the quantum algorithm presets and simulator.

Run from /backend with: uv run pytest tests/ -v
"""

import math

import pytest

from quantum.algorithms import (
    PresetError,
    deutsch_jozsa,
    grover,
    grover_iteration_snapshots,
    optimal_grover_iterations,
    qft,
)
from quantum.builder import (
    CircuitValidationError,
    GateSpec,
    build_circuit,
    parse_gates,
)
from quantum.simulate import simulate_circuit


def run_preset(preset: dict, shots: int = 2048) -> dict:
    gates = parse_gates(preset["gates"])
    return simulate_circuit(preset["num_qubits"], gates, shots=shots)


def input_register_bits(basis: str, num_input_qubits: int) -> str:
    """Extract input-register bits (qubits 0..n-1) from a little-endian label."""
    return basis[-num_input_qubits:]


# ---------------------------------------------------------------------------
# Deutsch-Jozsa
# ---------------------------------------------------------------------------

class TestDeutschJozsa:
    @pytest.mark.parametrize("constant_value", [0, 1])
    def test_constant_oracle_measures_all_zeros(self, constant_value):
        n = 3
        preset = deutsch_jozsa(n, "constant", constant_value=constant_value)
        result = run_preset(preset)
        # Every observed input register must be all zeros for a constant oracle.
        for basis, count in result["counts"].items():
            assert input_register_bits(basis, n) == "0" * n, (
                f"constant oracle produced non-zero input register {basis} "
                f"({count} shots)"
            )

    @pytest.mark.parametrize("mask", [0b001, 0b010, 0b111, 0b101])
    def test_balanced_oracle_never_measures_all_zeros(self, mask):
        n = 3
        preset = deutsch_jozsa(n, "balanced", balanced_mask=mask)
        result = run_preset(preset)
        for basis, count in result["counts"].items():
            assert input_register_bits(basis, n) != "0" * n, (
                f"balanced oracle produced all-zeros input register ({count} shots)"
            )

    def test_distinguishes_constant_from_balanced(self):
        """The whole point of DJ: one query separates the two oracle classes."""
        n = 4
        constant = run_preset(deutsch_jozsa(n, "constant"))
        balanced = run_preset(deutsch_jozsa(n, "balanced"))

        constant_all_zero = all(
            input_register_bits(b, n) == "0" * n for b in constant["counts"]
        )
        balanced_all_zero = any(
            input_register_bits(b, n) == "0" * n for b in balanced["counts"]
        )
        assert constant_all_zero is True
        assert balanced_all_zero is False

    def test_balanced_oracle_is_deterministic_in_statevector(self):
        """For mask=111, the input register collapses to |111> exactly."""
        n = 3
        preset = deutsch_jozsa(n, "balanced", balanced_mask=0b111)
        result = run_preset(preset)
        probs = {e["basis"]: e["probability"] for e in result["statevector"]}
        total_111 = sum(
            p for b, p in probs.items() if input_register_bits(b, n) == "111"
        )
        assert total_111 == pytest.approx(1.0, abs=1e-9)

    def test_invalid_params_rejected(self):
        with pytest.raises(PresetError):
            deutsch_jozsa(3, "bogus")
        with pytest.raises(PresetError):
            deutsch_jozsa(3, "balanced", balanced_mask=0)
        with pytest.raises(PresetError):
            deutsch_jozsa(0)


# ---------------------------------------------------------------------------
# Grover
# ---------------------------------------------------------------------------

class TestGrover:
    @pytest.mark.parametrize("n,marked", [(2, "11"), (2, "01"), (3, "101"), (3, "010"), (4, "1101")])
    def test_marked_state_is_most_probable(self, n, marked):
        preset = grover(n, marked)
        result = run_preset(preset)
        probs = {e["basis"]: e["probability"] for e in result["statevector"]}
        best = max(probs, key=probs.get)
        assert best == marked
        # Optimal iterations should give a clearly amplified probability.
        assert probs[marked] > 0.5

    def test_two_qubits_is_exact(self):
        """For n=2, one Grover iteration finds the marked state with certainty."""
        result = run_preset(grover(2, "10"))
        probs = {e["basis"]: e["probability"] for e in result["statevector"]}
        assert probs["10"] == pytest.approx(1.0, abs=1e-9)

    def test_amplitude_amplification_snapshots(self):
        """Probability grows from uniform 1/N toward ~1 over iterations."""
        n, marked = 3, "110"
        iters = optimal_grover_iterations(n)
        snaps = grover_iteration_snapshots(n, marked, iters)
        assert snaps[0]["marked_probability"] == pytest.approx(1 / 2**n, abs=1e-9)
        assert snaps[-1]["marked_probability"] > snaps[0]["marked_probability"]
        assert snaps[-1]["marked_probability"] > 0.9

    def test_optimal_iterations(self):
        assert optimal_grover_iterations(2) == 1
        assert optimal_grover_iterations(3) == 2
        assert optimal_grover_iterations(4) == 3

    def test_invalid_params_rejected(self):
        with pytest.raises(PresetError):
            grover(3, "11")  # wrong length
        with pytest.raises(PresetError):
            grover(3, "10a")
        with pytest.raises(PresetError):
            grover(1, "1")  # too few qubits


# ---------------------------------------------------------------------------
# Quantum Fourier Transform
# ---------------------------------------------------------------------------

class TestQFT:
    def test_qft_of_zero_state_is_uniform(self):
        n = 3
        result = run_preset(qft(n, "000"))
        expected = 1 / 2**n
        for entry in result["statevector"]:
            assert entry["probability"] == pytest.approx(expected, abs=1e-9)

    @pytest.mark.parametrize("n,input_state", [(2, "01"), (3, "101"), (3, "001")])
    def test_qft_matches_analytic_formula(self, n, input_state):
        """QFT|x> = (1/sqrt(N)) sum_k exp(2*pi*i*x*k/N) |k>."""
        result = run_preset(qft(n, input_state))
        N = 2**n
        x = int(input_state, 2)
        for entry in result["statevector"]:
            k = int(entry["basis"], 2)
            expected_phase = 2 * math.pi * x * k / N
            expected_re = math.cos(expected_phase) / math.sqrt(N)
            expected_im = math.sin(expected_phase) / math.sqrt(N)
            assert entry["real"] == pytest.approx(expected_re, abs=1e-9)
            assert entry["imag"] == pytest.approx(expected_im, abs=1e-9)

    def test_invalid_params_rejected(self):
        with pytest.raises(PresetError):
            qft(3, "0000")
        with pytest.raises(PresetError):
            qft(0)


# ---------------------------------------------------------------------------
# Builder and simulator plumbing
# ---------------------------------------------------------------------------

class TestBuilder:
    def test_bell_state(self):
        gates = [GateSpec("h", [0]), GateSpec("cx", [1], controls=[0])]
        result = simulate_circuit(2, gates, shots=1024)
        probs = {e["basis"]: e["probability"] for e in result["statevector"]}
        assert probs["00"] == pytest.approx(0.5, abs=1e-9)
        assert probs["11"] == pytest.approx(0.5, abs=1e-9)
        assert probs["01"] == pytest.approx(0.0, abs=1e-9)
        # Entangled qubits have maximally mixed reduced states.
        for bloch in result["bloch_vectors"]:
            assert bloch["purity"] == pytest.approx(0.5, abs=1e-9)

    def test_counts_only_valid_outcomes(self):
        gates = [GateSpec("h", [0]), GateSpec("cx", [1], controls=[0])]
        result = simulate_circuit(2, gates, shots=2048)
        assert set(result["counts"]).issubset({"00", "11"})
        assert sum(result["counts"].values()) == 2048

    def test_depth_and_gate_counts(self):
        gates = [GateSpec("h", [0]), GateSpec("h", [1]), GateSpec("cx", [1], controls=[0])]
        result = simulate_circuit(2, gates)
        assert result["gate_counts"] == {"h": 2, "cx": 1}
        assert result["total_gates"] == 3
        assert result["depth"] == 2

    def test_bloch_vector_plus_state(self):
        result = simulate_circuit(1, [GateSpec("h", [0])])
        bloch = result["bloch_vectors"][0]
        assert bloch["x"] == pytest.approx(1.0, abs=1e-9)
        assert bloch["y"] == pytest.approx(0.0, abs=1e-9)
        assert bloch["z"] == pytest.approx(0.0, abs=1e-9)

    def test_validation_errors(self):
        with pytest.raises(CircuitValidationError):
            build_circuit(2, [GateSpec("bogus", [0])])
        with pytest.raises(CircuitValidationError):
            build_circuit(2, [GateSpec("h", [5])])
        with pytest.raises(CircuitValidationError):
            build_circuit(2, [GateSpec("cx", [0], controls=[0])])
        with pytest.raises(CircuitValidationError):
            build_circuit(9, [GateSpec("h", [0])])
