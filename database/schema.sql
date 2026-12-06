-- ANATOMICA 3D — PostgreSQL Relational Schema
-- Supports hierarchical anatomy, multi-system mapping, asset provenance,
-- relationships, annotations, bookmarks, and saved exploration views.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS anatomical_systems (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    description TEXT NOT NULL,
    accent_color VARCHAR(16) NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS body_regions (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(128) NOT NULL,
    parent_region_id VARCHAR(64) REFERENCES body_regions(id) ON DELETE SET NULL,
    description TEXT NOT NULL,
    camera_target JSONB NOT NULL,
    camera_offset JSONB NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS anatomical_assets (
    id VARCHAR(64) PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    format VARCHAR(32) NOT NULL DEFAULT 'glb',
    compression VARCHAR(64) NOT NULL DEFAULT 'EXT_meshopt_compression',
    resolution VARCHAR(64) NOT NULL DEFAULT 'macroscopic',
    sex_variant VARCHAR(16) NOT NULL DEFAULT 'unisex',
    source_name VARCHAR(255) NOT NULL,
    source_url TEXT NOT NULL,
    license_name VARCHAR(128) NOT NULL,
    license_url TEXT NOT NULL,
    attribution_text TEXT NOT NULL,
    validation_status VARCHAR(64) NOT NULL DEFAULT 'verified',
    notes TEXT
);

CREATE TABLE IF NOT EXISTS anatomical_structures (
    id VARCHAR(128) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    latin_name VARCHAR(255),
    abbreviations JSONB NOT NULL DEFAULT '[]'::jsonb,
    classification VARCHAR(128) NOT NULL,
    system_id VARCHAR(64) NOT NULL REFERENCES anatomical_systems(id) ON DELETE RESTRICT,
    region_id VARCHAR(64) NOT NULL REFERENCES body_regions(id) ON DELETE RESTRICT,
    parent_id VARCHAR(128) REFERENCES anatomical_structures(id) ON DELETE SET NULL,
    asset_id VARCHAR(64) REFERENCES anatomical_assets(id) ON DELETE SET NULL,
    mesh_key VARCHAR(128),
    proxy_mesh_key VARCHAR(128),
    has_dedicated_mesh BOOLEAN NOT NULL DEFAULT FALSE,
    detail_level VARCHAR(32) NOT NULL DEFAULT 'macroscopic',
    sex_filter VARCHAR(16) NOT NULL DEFAULT 'both',
    layer_depth INTEGER NOT NULL DEFAULT 2,
    color_hex VARCHAR(16) NOT NULL DEFAULT '#cbd5e1',
    location TEXT NOT NULL,
    description TEXT NOT NULL,
    primary_function TEXT NOT NULL,
    origin JSONB NOT NULL DEFAULT '[]'::jsonb,
    insertion JSONB NOT NULL DEFAULT '[]'::jsonb,
    articulations JSONB NOT NULL DEFAULT '[]'::jsonb,
    innervation JSONB NOT NULL DEFAULT '[]'::jsonb,
    blood_supply JSONB NOT NULL DEFAULT '[]'::jsonb,
    clinical_relevance TEXT,
    camera_target JSONB,
    camera_offset JSONB,
    anchor_male JSONB,
    anchor_female JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_structures_system ON anatomical_structures(system_id);
CREATE INDEX IF NOT EXISTS idx_structures_region ON anatomical_structures(region_id);
CREATE INDEX IF NOT EXISTS idx_structures_parent ON anatomical_structures(parent_id);
CREATE INDEX IF NOT EXISTS idx_structures_mesh_key ON anatomical_structures(mesh_key);
CREATE INDEX IF NOT EXISTS idx_structures_name_trgm ON anatomical_structures USING gin (name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_structures_latin_trgm ON anatomical_structures USING gin (latin_name gin_trgm_ops);

CREATE TABLE IF NOT EXISTS anatomical_relationships (
    id SERIAL PRIMARY KEY,
    source_id VARCHAR(128) NOT NULL REFERENCES anatomical_structures(id) ON DELETE CASCADE,
    target_id VARCHAR(128) NOT NULL REFERENCES anatomical_structures(id) ON DELETE CASCADE,
    relationship_type VARCHAR(64) NOT NULL,
    notes TEXT,
    UNIQUE (source_id, target_id, relationship_type)
);

CREATE INDEX IF NOT EXISTS idx_rel_source ON anatomical_relationships(source_id);
CREATE INDEX IF NOT EXISTS idx_rel_target ON anatomical_relationships(target_id);

CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(64) PRIMARY KEY,
    username VARCHAR(128) UNIQUE NOT NULL,
    display_name VARCHAR(255),
    role VARCHAR(32) NOT NULL DEFAULT 'researcher',
    preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS anatomical_annotations (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    structure_id VARCHAR(128) NOT NULL REFERENCES anatomical_structures(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    world_position JSONB NOT NULL,
    sex_variant VARCHAR(16) NOT NULL DEFAULT 'male',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookmarks (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    structure_id VARCHAR(128) NOT NULL REFERENCES anatomical_structures(id) ON DELETE CASCADE,
    label VARCHAR(255) NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_views (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    sex_variant VARCHAR(16) NOT NULL DEFAULT 'male',
    visualization_mode VARCHAR(64) NOT NULL DEFAULT 'full_body',
    camera_position JSONB NOT NULL,
    camera_target JSONB NOT NULL,
    visible_systems JSONB NOT NULL,
    hidden_meshes JSONB NOT NULL DEFAULT '[]'::jsonb,
    isolated_mesh VARCHAR(128),
    explode_factor DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    clipping_state JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
