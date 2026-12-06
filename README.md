# ANATOMICA 3D — Interactive Digital Human Anatomy Laboratory

ANATOMICA 3D is a full-stack, interactive 3D human anatomy exploration platform built with **React**, **TypeScript**, **Three.js / React Three Fiber**, **Zustand**, **FastAPI**, and **PostgreSQL**.

## Architecture

- **`frontend/`**: React 18 + TypeScript + Vite + Three.js (`@react-three/fiber`, `@react-three/drei`) + Zustand + Tailwind CSS + Framer Motion.
  - Real `EXT_meshopt_compression` GLB decoding (`MeshoptDecoder` + `DRACOLoader` support).
  - 360° orbit, pan, zoom, anatomical presets (`Ant`, `Post`, `L Lat`, `R Lat`, `Sup`), raycast hover highlighting, click-to-focus camera transitions, isolation, hiding, per-system & per-structure opacity sliders, progressive layer peeling, radial exploded view, sagittal/coronal/transverse clipping planes, 3D distance measurement (`cm`/`mm`), and 3D surface annotations.
- **`backend/`**: Python FastAPI REST API + SQLAlchemy 2.0 ORM.
  - Indexed anatomical search across common names, Latin names, abbreviations, systems, regions, and descriptions.
  - Hierarchical tree & breadcrumb retrieval, mesh-to-structure lookup, bookmarks, 3D annotations, and saved views.
- **`database/`**: PostgreSQL 16 schema (`database/schema.sql`) with `pg_trgm` trigram search indexing across `anatomical_systems`, `body_regions`, `anatomical_assets`, `anatomical_structures`, `anatomical_relationships`, `anatomical_annotations`, `users`, `bookmarks`, and `saved_views`.
- **`assets/` & `docs/`**: Asset provenance manifest (`assets/manifest.json`), attributions (`docs/ASSET_ATTRIBUTIONS.md`), and asset pipeline guide (`docs/ADDING_ANATOMY_ASSETS.md`).

## Verified 3D Anatomical Assets & Licensing

- **Male & Female Full-Body Models** (`frontend/public/models/anatomy-male.glb`, `anatomy-female.glb`): Adapted from `open-anatomy-3d` (**CC BY 4.0**), built from:
  - **BodyParts3D 4.0** © The Database Center for Life Science (DBCLS), **CC BY 4.0**
  - **Human Reference Atlas — 3D Reference Organ Set (united female v1.10)**, HuBMAP, **CC BY 4.0**
  - **MakeHuman hm08** female body surface, **CC0 1.0**

Structures without a dedicated segmented sub-mesh in the GLB bundle explicitly disclose parent-mesh proxy rendering in the inspector rather than fabricating non-validated geometry.

## Quick Start

### 1. Run with Docker Compose (PostgreSQL + FastAPI)
```powershell
docker compose up -d
```

### 2. Run Backend Locally (SQLite fallback or PostgreSQL via `DATABASE_URL`)
```powershell
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Run backend tests:
```powershell
cd backend
python -m pytest -v
```

### 3. Run Frontend Development Server
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.
