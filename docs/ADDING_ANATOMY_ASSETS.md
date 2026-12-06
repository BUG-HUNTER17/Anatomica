# Adding New Anatomical Models & Structures to ANATOMICA 3D

## 1. Asset Licensing & Provenance Requirements
Before adding any 3D mesh asset to ANATOMICA 3D:
1. Verify that the source dataset carries a compatible open license (such as **CC BY 4.0**, **CC0 1.0**, or **Public Domain**). Avoid mixing incompatible ShareAlike terms without updating project licensing notices.
2. Record the asset entry in `assets/manifest.json` and `docs/ASSET_ATTRIBUTIONS.md`.
3. Register the asset in `ASSETS` inside `backend/app/data/seed_data.py` (or insert directly into `anatomical_assets` in PostgreSQL).

## 2. Geometry & Coordinate Standards
- **Format:** `.glb` (binary glTF 2.0)
- **Compression:** `EXT_meshopt_compression` or **Draco** (`frontend/public/draco/` decoder path is preconfigured in `AnatomyModel.tsx`)
- **Textures:** Standard PBR or **KTX2** compressed textures
- **Coordinate Space:** Right-handed **Y-up in meters**, with plantar foot plane near `y = 0.0` and anterior facing `+Z`.
- **Node Naming:** Every independently selectable mesh inside the `.glb` must carry a stable, unique `mesh.name` matching `anatomical_structures.mesh_key`.

## 3. Registering New Anatomical Structures
1. Add the structure record to `backend/app/data/seed_data.py` (or insert into PostgreSQL `anatomical_structures`):
   - Assign a unique `id` (e.g., `muscle_biceps_brachii_l`).
   - Link `system_id` (one of the 12 systems), `region_id` (one of the 18 primary regions), and `parent_id`.
   - If the structure has its own segmented mesh in the `.glb`, set `mesh_key` and `has_dedicated_mesh = True`.
   - If it is a deeper subdivision or microscopic/histological entity awaiting a dedicated model, set `has_dedicated_mesh = False` and set `proxy_mesh_key` to the closest parent mesh. Never fabricate placeholder geometry as accurate anatomy.
2. Add anatomical relationships (`synergist`, `antagonist`, `articulates_with`, `supplies`, `drains_into`, etc.) to `RELATIONSHIPS`.
3. Regenerate the static frontend seed bundle if running offline fallback mode:
   ```powershell
   cd backend
   python -c "import json; from app.data.seed_data import SYSTEMS, BODY_REGIONS, ASSETS, RELATIONSHIPS, build_structures; data = {'systems': SYSTEMS, 'regions': BODY_REGIONS, 'assets': ASSETS, 'structures': build_structures(), 'relationships': RELATIONSHIPS}; open('../frontend/public/data/anatomy-seed.json', 'w', encoding='utf-8').write(json.dumps(data))"
   ```
