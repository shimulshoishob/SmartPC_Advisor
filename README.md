# SmartPC_Advisor 🖥️

> **Build Smarter. Spend Better.**

**SmartPC Advisor** is a web-based computer component recommendation and PC build analysis system designed to help users select the most suitable components based on their **budget, intended usage, compatibility, performance, and price-to-performance value**.

The system uses a **rule-based recommendation and scoring approach instead of AI/ML**. Users provide their budget and requirements, and the system evaluates available components using compatibility rules, performance scores, pricing data, and weighted recommendation criteria to generate suitable PC configurations.


## Status at a glance

| | |
|---|---|
| Backend | FastAPI + SQLAlchemy + Alembic, deterministic engines — **working, 101 automated tests passing** |
| Frontend | Next.js 15 + React 19 + TypeScript + Tailwind — **builds, 13 unit tests passing; core flow verified manually in a browser** |
| Database | SQLite for local dev, PostgreSQL via `DATABASE_URL` (**PostgreSQL not exercised in this environment**) |
| Catalog | **Demo only.** 100 parts with *unreviewed* specs and *placeholder* prices. See "Data honesty" below |

## Quick start

Requirements: Python 3.11+, Node 20+.

Run everything with one command from the project folder (installs on first run, starts both servers, opens the browser; Ctrl+C stops them):

```bash
python3 run.py
```

For a demo or presentation, `python3 run.py --prod` builds the frontend first and then serves much faster pages (code edits are not picked up until you restart).

Or start each part manually:

```bash
# 1) Backend
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt   # requirements.txt alone is enough to run, without tests
cp .env.example .env            # edit JWT_SECRET; DEMO_MODE=true loads the demo catalog (dev only)
uvicorn app.main:app --reload --port 8000     # API docs: http://localhost:8000/docs

# optional: create an administrator (prompts for a password, min 10 chars)
python -m app.cli create-admin you@example.com

# 2) Frontend (new terminal)
cd frontend
npm install
cp .env.example .env.local
npm run dev                      # http://localhost:3000
```

Tests and measurements:

```bash
cd backend && PYTHONPATH=. pytest -q          # 101 tests
cd backend && PYTHONPATH=. python scripts/bench.py   # recommendation latency on a 300-part synthetic catalog
cd frontend && npm test                       # vitest
cd frontend && npx playwright install chromium && npm run build && npm start & npm run e2e   # needs backend running
```

## Data honesty (read this)

The product rules forbid fabricated specs, prices, benchmarks and URLs. What that means in this repo:

* **Specifications** in `backend/app/seed_data.py` were entered from general knowledge of public manufacturer specs and are **not verified by an administrator**. Anything uncertain is left out and treated as *unknown*. They are stored with `verified=false`.
* **Prices are placeholders** (data source "SmartPC demo placeholder (NOT a retailer price)", `is_demo=true`). No Bangladeshi retailer price has been collected. The UI labels them everywhere.
* **No benchmark records** are loaded. Performance indices are *spec-based estimates* (cores × clock, FP32 TFLOPs, VRAM, RAM/storage capacity). If an admin records a `relative_perf` benchmark with a documented methodology, it overrides the spec index.
* **No product URLs** are stored; sources link only to manufacturer home pages.
* `DEMO_MODE` and `ALLOW_UNVERIFIED` must be **false in production**; then only admin-verified components with recorded prices are recommended and no demo data is seeded.
* Many demo GPUs have no length (it varies by board partner), so most demo builds show **"Not fully verified"** rather than a false "compatible". This is intended behaviour.

## Architecture

```mermaid
flowchart LR
  U[Browser: Next.js UI] -->|REST /api/v1-style JSON| API[FastAPI routers]
  A[Admin UI] -->|JWT bearer| API
  API --> SVC[services: catalog snapshot, weights, rules]
  SVC --> REC[RecommendationEngine]
  REC --> CC[CompatibilityChecker]
  REC --> PE[PowerEstimator]
  REC --> SC[Scoring service]
  REC --> EX[Explanation service]
  SVC --> DB[(SQLAlchemy → SQLite/PostgreSQL)]
  API --> PDF[reportlab PDF]
```

* All business logic is on the backend; `backend/app/engines/*` are **pure functions** of (catalog snapshot, requirement, rules, weights): deterministic, no DB access, no randomness.
* Recommendation pipeline: validate → allocate budget → filter/prune candidates → combine → hard compatibility rules → reject conflicts → power & PSU → workload/value/budget/upgrade scores → rank → up to 3 *distinct* builds with explanations. Labels (Best Overall Value / Performance / Upgrade Potential) go to the true metric winner; if one build wins several, it carries all labels and the rest are marked "Runner-up".
* `S = 0.45·W + 0.30·V + 0.15·B + 0.10·U`, factors 0–100, weights stored in `scoring_weights` (admin-editable, must sum to 100%, versioned, audited). Every build stores `formula_version` and `weights_version`.
* Compatibility states: `compatible` (every rule evaluated and passed) · `warning` · `unknown` (a critical spec is missing — never shown as compatible) · `incompatible` (never recommended).
* Builds are **immutable snapshots** (components, specs, prices, sources, findings) so shared links never change when the catalog does.

### Domain model (UML)

```mermaid
classDiagram
  class User {id; email; role}
  class Requirement {budget; primary; secondary; resolution; preferences}
  class RecommendationEngine {recommend(); select(); cheapest_valid()}
  class ScoringWeight {version; workload; value; budget; upgrade}
  class Administrator
  class CompatibilityRule {code; severity; active; explanation}
  class CompatibilityChecker {check_build()}
  class Warning {status; message; components}
  class PowerEstimator {estimate_power()}
  class Build {id; total_price; snapshot; formula_version}
  class Component {category; brand; model; specs; verified}
  class CPU
  class GPU
  class Motherboard
  class RAM
  class Storage
  class PSU
  class Case
  class CPUCooler
  class DataSource {name; url; kind; verification_status}
  class PriceRecord {amount; recorded_at; is_demo; outdated}
  class BenchmarkRecord {value; methodology}
  User "1" --> "*" Requirement : enters
  Requirement --> RecommendationEngine : processed by
  RecommendationEngine ..> ScoringWeight : uses
  RecommendationEngine --> "*" Build : generates, ranks
  CompatibilityChecker ..> CompatibilityRule : applies
  CompatibilityChecker --> "*" Warning : produces
  CompatibilityChecker ..> Build : evaluates
  PowerEstimator ..> Build : estimates
  Build "1" o-- "*" Component : BuildComponent
  Component <|-- CPU
  Component <|-- GPU
  Component <|-- Motherboard
  Component <|-- RAM
  Component <|-- Storage
  Component <|-- PSU
  Component <|-- Case
  Component <|-- CPUCooler
  Component --> DataSource : spec source
  Component "1" --> "*" PriceRecord
  Component "1" --> "*" BenchmarkRecord
  PriceRecord --> DataSource
  Administrator --|> User
  Administrator ..> Component : maintains
  Administrator ..> CompatibilityRule : maintains
  Administrator ..> ScoringWeight : maintains
```

**Deliberate deviations from the UML/prompt:** the eight `*Details` tables are one `components` table with a per-category validated JSON `specs` column (`app/specs.py`), which keeps filtering/admin entry simple; `Warning` records live inside the build snapshot rather than a table; `Requirement` is stored on the build; `Administrator` is a `role` on `User`; `UseCaseProfile` is code (`engines/scoring.PROFILES`), not a table. Alembic migration `0001` covers the schema.

## API (OpenAPI at `/docs`)

Public: `GET /api/meta · /api/categories · /api/components[?category,q,brand,min_price,max_price,sort,page] · /api/components/{id} · /api/components/{id}/prices · /api/components/{id}/alternatives · /api/benchmarks · /api/data-sources · /api/recommendations/minimum-budget`
`POST /api/recommendations · /api/compatibility/check · /api/builder/options · /api/builder/advice · /api/builds/compare · /api/builds/{id}/swap` · `GET /api/builds/{id} · /api/builds/{id}/pdf`

Admin (JWT, role re-checked in the DB): `POST /api/auth/login`, `POST /api/admin/components|sources|price-records|benchmarks|compatibility-rules`, `PATCH /api/admin/components/{id}|compatibility-rules/{id}|scoring-weights`, `POST /api/admin/components/{id}/images` (raw JPEG, PNG or WebP body, 5 MB max, 10 per component), `POST /api/admin/images/{id}/primary`, `DELETE /api/admin/images/{id}`, `POST /api/admin/price-records/{id}/outdated`, `GET /api/admin/dashboard|audit-events|compatibility-rules`.

Notes: `POST /api/builds` is intentionally **not** implemented (405) — builds are created only by the engine (`/recommendations`, `/swap`) so snapshots cannot be forged. Paths are `/api/...` (not yet versioned `/api/v1`).

## Security

bcrypt password hashing · JWT bearer auth with DB role re-check · all admin routes behind `current_admin` · Pydantic validation on every input · decimal-safe money (`Numeric(12,2)`/`Decimal`) · per-IP in-memory rate limit · CORS allow-list · audit log for admin writes · new/edited components start `verified=false` · no credentials in the repo. **Known limits:** admin token is kept in `sessionStorage` (XSS-exposed; use httpOnly cookies for production); the rate limiter is per-process (use a gateway/Redis when scaling); no account system for end users (saved builds/compare lists live in the browser's localStorage).

## Themes

Light, dark and pink, chosen with the buttons in the header and remembered in the browser. A first-time visitor gets light or dark to match their device. All colours are CSS variables in `frontend/src/app/globals.css`; use those Tailwind names (`bg-card`, `text-ink`, `bg-accent`, …) instead of fixed colours so new screens work in every theme.

## PC Builder

`/builder` lets people pick parts one by one. The selection lives in the address (`/builder?cpu=4&motherboard=24&gpu=20`), so it can be bookmarked and shared without an account. Pickers hide parts that do not fit (untick **Compatible only** to see why), conflicts offer a button to the compatible alternatives, and **Smart Advisor** suggests swaps from spec-based estimates.

Three checks (RAM height under an air cooler, M.2 PCIe generation, M.2 lane sharing) need the optional specs `height_mm`, `max_ram_height_mm`, `pcie_gen`, `m2_pcie_gen` and `m2_sharing_note`. The demo catalog records them for only some parts (no cooler has `max_ram_height_mm`); add the rest from manufacturer sources through the admin API. Liquid coolers are checked by radiator size against the case's `max_radiator_mm`.

Card photos are padded to a white square without cropping (`?w=640&fit=square`, add `&format=jpg` for JPEG). They are made on first view; `python -m app.cli make-thumbnails` makes them all in advance.

## Docker (backend API)

```bash
docker build -t smartpc-api backend
docker run -p 8000:8000 -v smartpc-data:/data -e JWT_SECRET="$(openssl rand -hex 32)" -e DEMO_MODE=true -e ALLOW_UNVERIFIED=true smartpc-api
```

Leave out the two demo settings for a real catalog. The image has not been built or run yet.

## Deployment

1. Provision PostgreSQL; set `DATABASE_URL=postgresql+psycopg2://…`, a long random `JWT_SECRET`, `CORS_ORIGINS=https://your-domain`, `DEMO_MODE=false`, `ALLOW_UNVERIFIED=false`.
2. `cd backend && alembic upgrade head` (don't rely on `create_all`), then `python -m app.cli init-db` (seeds rules + default weights) and `create-admin`.
3. Run `uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2` behind an HTTPS reverse proxy (Caddy/nginx).
4. Frontend: set `NEXT_PUBLIC_API_URL`, `npm run build && npm start` (or Vercel).
5. Backups: nightly `pg_dump` with retention and a periodic restore test (not automated here).
6. Real data: enter manufacturer specs + sources through the admin API, verify each component, then record prices from permitted sources only.

## Measured / not measured

* **Measured:** recommendation latency on a 300-part *synthetic* in-memory catalog (`scripts/bench.py`): median 0.05–0.29 s, max 0.57 s on a dev laptop (single process). 101 backend tests pass.
* **Not measured:** initial page load, 50-user concurrency, PostgreSQL behaviour, mobile layout on real devices. Playwright specs exist in `frontend/e2e/` but **were not run** (browsers not installed).

## Not implemented / remaining

* Admin UI covers dashboard, component images, data-quality list, verify, price entry, scoring weights, rule toggles, audit log. **Component/source/benchmark creation is API-only** (no forms).
* Bulk import: `cd backend && python -m app.cli import-images ../component_images` adds the photos in that folder (see its `manifest.json` and `skip.txt`); running it again adds nothing twice. Add a range such as `51-100` to import only those components.
* Resized copies of photos are made on first view in `backend/uploads/resized/` and can be deleted at any time.
* SQLite runs in WAL mode: to back it up while the app is running, use `sqlite3 smartpc.db ".backup copy.db"` rather than copying the file.
* Uploaded images are stored in `backend/uploads/` (ignored by git, set `UPLOAD_DIR` to change); back them up with the database.
* No real data: Bangladesh retailer prices, verified specs, benchmark imports, price history (needs permitted feeds/imports).
* No user accounts (saved builds are per-browser). No Bangla UI (English only; strings are not yet externalised). No budget-increase "what changes" table beyond the minimum-budget diagnosis.
* GPU thickness, lane-sharing restrictions and PSU quality evidence are not modelled; CPU/chipset support relies on series lists.
* Bundled TypeScript is pinned to 5.x (Next 15 doesn't support 7).

## Repository layout

```
backend/   app/{engines,routers,models.py,specs.py,seed*.py}  migrations/  tests/  scripts/bench.py
frontend/  src/{app,components,lib}  e2e/
Class Diagram/  Requirement Analysis/  Feasibility Report/  Documentation /   (original project documents)
```

---

## Original project overview

### 🚀 Core Features

* 💰 **Budget-Based PC Recommendations**
* 🔧 **Component Compatibility Checking**
* ⚡ **Performance Comparison**
* 💵 **Price & Total Build Cost Analysis**
* 📊 **Price-to-Performance Scoring**
* 🖥️ **Complete PC Build Generation**
* 🔄 **Alternative Component Suggestions**
* 📈 **Build Performance Visualization**
* 🔍 **What-If Component Analysis**

### 🧠 Recommendation Process

```text
User Requirements
       ↓
Budget Filtering
       ↓
Compatibility Checking
       ↓
Performance Evaluation
       ↓
Price-to-Performance Analysis
       ↓
Weighted Scoring
       ↓
Recommended PC Build
```

### 🛠️ Planned Technology Stack

* **Frontend:** React / Next.js
* **Backend:** Python / FastAPI
* **Database:** PostgreSQL / MySQL
* **Data Processing:** Python, Pandas, NumPy
* **Visualization:** Chart.js / Recharts

### 🔮 Future Enhancements

* Real-time component price tracking
* Advanced bottleneck analysis
* Automated upgrade recommendations
* Regional price comparison
* Build saving and sharing
* Mobile application
* AI/ML-based personalized recommendations

### 🎯 Project Goal

The goal of SmartPC Advisor is to make PC building **simpler, more transparent, and data-driven** by helping users find a balanced configuration that provides the best combination of **performance, compatibility, and value within their budget**.

> **Budget → Compatibility → Performance → Value → Recommendation**
