# Quantum Circuit Visualizer

An interactive, educational quantum computing workbench. Build circuits gate-by-gate, simulate them on a local Qiskit Aer statevector simulator, and explore the resulting quantum state through multiple real-time visualizations. Ships three one-click algorithm presets and a KaTeX-rendered textbook-style Rulebook.

**Live demo:** https://v0-quantum-circuit-visualizer-v1.vercel.app/

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Local Development](#local-development)
- [Backend API](#backend-api)
- [Running Tests](#running-tests)
- [Deployment](#deployment)
- [Limits](#limits)

---

## Features

**Circuit Composer**
- Click-to-place gate palette: H, X, Y, Z, S, T, CX (CNOT), CZ, Measure
- 1–8 qubits, automatic column layout, click a placed gate to remove it
- Undo last gate, clear all, configurable shot count

**Visualization Suite** (updates after every run)
- **Q-sphere** — draggable 3D projection; node size = probability, color = phase angle, latitude = Hamming weight
- **Amplitude bars** — per-basis-state bars showing magnitude, probability, and phase angle
- **Histogram** — sampled shot counts overlaid with the exact theoretical distribution
- **Bloch spheres** — per-qubit reduced states; entangled qubits show a shortened (mixed) vector with purity label

**Algorithm Presets** (loaded into the composer as an editable gate list)
- **Deutsch–Jozsa** — constant vs. balanced oracles, configurable input size (1–7 qubits)
- **Grover search** — configurable marked state; charts P(marked) after every iteration to show amplitude amplification and the overshoot phenomenon
- **QFT** — Quantum Fourier Transform for any basis input state; phase winding visible in the amplitude view

**Results Panel**
- Circuit depth, total gate count, top measurement outcomes
- Qiskit ASCII circuit diagram

**Rulebook** (`/rulebook`)
- KaTeX-rendered reference covering: qubits, single- and multi-qubit gates, measurement, entanglement, all three algorithms, and bit-ordering conventions

---

## Architecture

Two independent services deployed on Vercel with the `services` routing:

| Service | Directory | Role |
|---------|-----------|------|
| Next.js frontend | `frontend/` | Circuit composer UI, visualizations, Rulebook page |
| FastAPI backend | `backend/` | Circuit building, statevector + shot simulation, algorithm presets |

The frontend calls `/api/...`; Vercel routes these to the FastAPI backend. The backend routes are defined with the `/api` prefix to match what Vercel forwards. No IBM Quantum account is needed — all simulation runs locally on Qiskit Aer.

```
browser → frontend (Next.js, port 3000)
              └─ /api/* → backend (FastAPI + Qiskit Aer, port 8000)
```

---

## Project Structure

```
quantum-circuit-visualizer/
├── vercel.json                  # Vercel services routing config
├── package.json                 # Root: dev (concurrently) + build scripts
├── pnpm-workspace.yaml          # pnpm workspace pointing to frontend/
├── pnpm-lock.yaml               # Root lockfile (concurrently only)
│
├── frontend/
│   ├── app/
│   │   ├── layout.tsx           # Root layout + metadata
│   │   ├── page.tsx             # Main workbench page
│   │   ├── globals.css          # Tailwind v4 theme tokens
│   │   └── rulebook/
│   │       └── page.tsx         # Rulebook page
│   ├── components/
│   │   ├── site-header.tsx
│   │   ├── workbench.tsx        # Top-level layout (composer + viz)
│   │   ├── composer/
│   │   │   ├── composer-panel.tsx
│   │   │   ├── circuit-canvas.tsx
│   │   │   └── gate-palette.tsx
│   │   ├── presets/
│   │   │   └── preset-panel.tsx
│   │   ├── results/
│   │   │   └── results-panel.tsx
│   │   ├── viz/
│   │   │   ├── viz-panel.tsx
│   │   │   ├── q-sphere.tsx
│   │   │   ├── amplitude-bars.tsx
│   │   │   ├── histogram.tsx
│   │   │   └── bloch-spheres.tsx
│   │   └── rulebook/
│   │       └── math.tsx         # KaTeX renderer
│   ├── lib/
│   │   ├── api.ts               # Typed fetch helpers for /api/*
│   │   ├── types.ts             # Shared TypeScript types
│   │   └── utils.ts             # cn() utility
│   ├── public/
│   │   └── icon.svg
│   ├── next.config.ts           # Dev proxy: /api/* → localhost:8000/api/*
│   ├── package.json
│   ├── pnpm-lock.yaml
│   ├── postcss.config.mjs
│   └── tsconfig.json
│
└── backend/
    ├── main.py                  # FastAPI app + all route handlers
    ├── pyproject.toml           # Python dependencies (uv)
    ├── uv.lock                  # Locked Python dependency tree
    ├── quantum/
    │   ├── __init__.py
    │   ├── builder.py           # Gate parsing + Qiskit circuit construction
    │   ├── simulate.py          # Aer statevector + shot simulation
    │   └── algorithms.py        # DJ, Grover, QFT preset builders
    └── tests/
        └── test_algorithms.py   # 28 pytest cases
```

---

## Tech Stack

**Frontend**
| Package | Version | Purpose |
|---------|---------|---------|
| Next.js | 16 | React framework, App Router |
| React | 19 | UI |
| Tailwind CSS | 4 | Styling (CSS-first config in globals.css) |
| Recharts | 3 | Histogram + Grover amplification chart |
| KaTeX | 0.17 | LaTeX math rendering in Rulebook |
| SWR | 2 | Data fetching / caching |
| lucide-react | 1 | Icons |

**Backend**
| Package | Version | Purpose |
|---------|---------|---------|
| FastAPI | 0.115+ | HTTP API framework |
| Qiskit | 1.3+ | Circuit construction, ASCII diagrams |
| Qiskit Aer | 0.15+ | Statevector + shot simulation |
| NumPy | (via Qiskit) | Linear algebra |
| uv | — | Python package manager |

---

## Local Development

### Prerequisites

- Node.js 20+ and [pnpm](https://pnpm.io/) 10+
- Python 3.12+ and [uv](https://docs.astral.sh/uv/)

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/your-username/quantum-circuit-visualizer.git
cd quantum-circuit-visualizer

# 2. Install root dev dependencies (concurrently)
pnpm install

# 3. Install frontend dependencies
cd frontend && pnpm install && cd ..

# 4. Install backend dependencies
cd backend && uv sync && cd ..

# 5. Start both services
pnpm dev
```

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- API docs (Swagger): http://localhost:8000/docs

`pnpm dev` uses `concurrently` to run Next.js on port 3000 and uvicorn on port 8000 simultaneously. The Next.js dev proxy (`next.config.ts`) forwards `/api/*` to the backend so you never need to configure CORS manually.

---

## Backend API

All routes are prefixed with `/api`.

| Method | Route | Description |
|--------|-------|-------------|
| `GET` | `/api/health` | Liveness check — returns `{"status":"ok","simulator":"qiskit-aer"}` |
| `POST` | `/api/simulate` | Simulate a circuit; returns statevector, counts, Bloch vectors, stats, ASCII diagram |
| `POST` | `/api/presets/deutsch-jozsa` | Build a Deutsch–Jozsa circuit |
| `POST` | `/api/presets/grover` | Build a Grover circuit + per-iteration amplification snapshots |
| `POST` | `/api/presets/qft` | Build a QFT circuit for a basis input state |
| `GET` | `/api/presets/grover/optimal-iterations` | Compute optimal Grover iteration count for `n` qubits |

### POST /api/simulate

```json
{
  "num_qubits": 2,
  "gates": [
    { "name": "h", "targets": [0], "controls": [] },
    { "name": "cx", "targets": [1], "controls": [0] }
  ],
  "shots": 1024
}
```

Response includes: `statevector`, `counts`, `probabilities`, `bloch_vectors`, `stats` (depth, gate_count), `diagram`.

### Bit Convention

Qiskit little-endian throughout: in the bitstring `"011"`, the **rightmost** character is qubit 0.

---

## Running Tests

```bash
cd backend
uv run pytest -v
```

28 test cases covering:
- Circuit builder validation (qubit bounds, unknown gates, control/target collisions)
- Bell-state statevector correctness
- Deutsch–Jozsa: constant returns `|0...0>`, balanced never does — for every mask
- Grover: P(marked) follows the theoretical `sin²((2k+1)θ)` curve within tolerance
- QFT: output amplitudes match the analytic DFT formula
- Bit-ordering conventions

---

## Deployment

This project deploys to Vercel using the **Services** framework (multi-service routing).

### vercel.json

```json
{
  "services": {
    "frontend": { "root": "frontend/", "framework": "nextjs" },
    "backend":  { "root": "backend/",  "framework": "python", "entrypoint": "main:app" }
  },
  "rewrites": [
    { "source": "/api/(.*)", "destination": { "service": "backend" } },
    { "source": "/(.*)",     "destination": { "service": "frontend" } }
  ]
}
```

### Steps

1. Push to GitHub
2. Import the repo in Vercel
3. Set **Framework Preset** to **Services** (Settings → Build & Deployment)
4. Click **Deploy** — no environment variables required

---

## Limits

- Maximum **8 qubits** (256 amplitudes) to keep the UI legible and API responses fast
- Maximum **100,000 shots** per simulation run
- No persistent storage — every simulation is stateless
