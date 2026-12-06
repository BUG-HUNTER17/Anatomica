import type {
  AnatomicalAsset,
  AnatomicalSystem,
  AnnotationItem,
  BodyRegion,
  BookmarkItem,
  SavedViewItem,
  SearchResultItem,
  SexVariant,
  StructureDetail,
  StructureSummary,
  StructureTreeNode,
} from '../types/anatomy';

interface StaticSeedBundle {
  systems: AnatomicalSystem[];
  regions: BodyRegion[];
  assets: AnatomicalAsset[];
  structures: Array<StructureDetail & { parent_id?: string | null }>;
  relationships: Array<{
    source_id: string;
    target_id: string;
    relationship_type: string;
    notes?: string;
  }>;
}

let seedCache: StaticSeedBundle | null = null;
let seedPromise: Promise<StaticSeedBundle> | null = null;
let backendAvailable: boolean | null =
  import.meta.env.VITE_STATIC_ONLY === 'true' ? false : null;
let probePromise: Promise<boolean> | null = null;

async function loadSeed(): Promise<StaticSeedBundle> {
  if (seedCache) return seedCache;
  if (!seedPromise) {
    seedPromise = fetch('/data/anatomy-seed.json')
      .then((res) => res.json() as Promise<StaticSeedBundle>)
      .then((data) => {
        seedCache = data;
        return data;
      });
  }
  return seedPromise;
}

async function ensureBackendAvailable(): Promise<boolean> {
  if (backendAvailable !== null) return backendAvailable;
  if (!probePromise) {
    probePromise = fetch('/api/health', { headers: { Accept: 'application/json' } })
      .then(async (res) => {
        const ct = res.headers.get('content-type') ?? '';
        if (!res.ok || !ct.includes('application/json')) return false;
        const body = (await res.json()) as { status?: string };
        return body?.status === 'ok';
      })
      .catch(() => false)
      .then((ok) => {
        backendAvailable = ok;
        return ok;
      });
  }
  return probePromise;
}

async function fetchApi<T>(path: string, init?: RequestInit): Promise<T> {
  const isUp = await ensureBackendAvailable();
  if (!isUp) {
    throw new Error('Backend unavailable — using local anatomy dataset');
  }
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    throw new Error(`API ${res.status}: ${await res.text()}`);
  }
  if (res.status === 204) return undefined as T;
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('application/json')) {
    backendAvailable = false;
    throw new Error('Non-JSON API response — falling back to static dataset');
  }
  return (await res.json()) as T;
}

function buildDetailFromSeed(seed: StaticSeedBundle, id: string): StructureDetail | null {
  const found = seed.structures.find((s) => s.id === id);
  if (!found) return null;

  const ancestors: StructureSummary[] = [];
  let cursor = found.parent_id;
  const visited = new Set<string>([found.id]);
  while (cursor && !visited.has(cursor)) {
    visited.add(cursor);
    const parent = seed.structures.find((s) => s.id === cursor);
    if (!parent) break;
    ancestors.unshift(parent);
    cursor = parent.parent_id;
  }

  const children = seed.structures.filter((s) => s.parent_id === found.id);
  const related = [
    ...seed.relationships
      .filter((r) => r.source_id === found.id)
      .map((r) => {
        const target = seed.structures.find((s) => s.id === r.target_id);
        if (!target) return null;
        return {
          id: target.id,
          name: target.name,
          latin_name: target.latin_name,
          system_id: target.system_id,
          region_id: target.region_id,
          mesh_key: target.mesh_key,
          proxy_mesh_key: target.proxy_mesh_key,
          has_dedicated_mesh: target.has_dedicated_mesh,
          relationship_type: r.relationship_type,
          notes: r.notes,
        };
      }),
    ...seed.relationships
      .filter((r) => r.target_id === found.id)
      .map((r) => {
        const source = seed.structures.find((s) => s.id === r.source_id);
        if (!source) return null;
        return {
          id: source.id,
          name: source.name,
          latin_name: source.latin_name,
          system_id: source.system_id,
          region_id: source.region_id,
          mesh_key: source.mesh_key,
          proxy_mesh_key: source.proxy_mesh_key,
          has_dedicated_mesh: source.has_dedicated_mesh,
          relationship_type: `inverse:${r.relationship_type}`,
          notes: r.notes,
        };
      }),
  ].filter((x): x is NonNullable<typeof x> => x !== null);

  return {
    ...found,
    system: seed.systems.find((sys) => sys.id === found.system_id) ?? null,
    region: seed.regions.find((reg) => reg.id === found.region_id) ?? null,
    asset: seed.assets.find((a) => a.id === (found.sex_filter === 'female' ? 'open_anatomy_female_glb' : 'open_anatomy_male_glb')) ?? null,
    ancestors,
    children,
    related,
  };
}

const LOCAL_BOOKMARKS_KEY = 'anatomica_bookmarks_v1';
const LOCAL_ANNOTATIONS_KEY = 'anatomica_annotations_v1';
const LOCAL_VIEWS_KEY = 'anatomica_views_v1';

export const anatomyApi = {
  isBackendOnline: () => backendAvailable === true,

  async getSystems(): Promise<AnatomicalSystem[]> {
    try {
      return await fetchApi<AnatomicalSystem[]>('/api/systems');
    } catch {
      backendAvailable = false;
      return (await loadSeed()).systems;
    }
  },

  async getRegions(): Promise<BodyRegion[]> {
    try {
      return await fetchApi<BodyRegion[]>('/api/regions');
    } catch {
      return (await loadSeed()).regions;
    }
  },

  async getAssets(): Promise<AnatomicalAsset[]> {
    try {
      return await fetchApi<AnatomicalAsset[]>('/api/assets');
    } catch {
      return (await loadSeed()).assets;
    }
  },

  async getStructures(sex?: SexVariant): Promise<StructureSummary[]> {
    try {
      const q = sex ? `?sex=${sex}` : '';
      return await fetchApi<StructureSummary[]>(`/api/structures${q}`);
    } catch {
      const seed = await loadSeed();
      return seed.structures.filter((s) => !sex || s.sex_filter === 'both' || s.sex_filter === sex);
    }
  },

  async getStructureTree(sex?: SexVariant): Promise<StructureTreeNode[]> {
    try {
      const q = sex ? `?sex=${sex}` : '';
      return await fetchApi<StructureTreeNode[]>(`/api/structures/tree${q}`);
    } catch {
      const seed = await loadSeed();
      const map = new Map<string, StructureTreeNode>();
      const filtered = seed.structures.filter((s) => !sex || s.sex_filter === 'both' || s.sex_filter === sex);
      for (const s of filtered) {
        map.set(s.id, { ...s, children: [] });
      }
      const roots: StructureTreeNode[] = [];
      for (const node of map.values()) {
        if (node.parent_id && map.has(node.parent_id)) {
          map.get(node.parent_id)!.children.push(node);
        } else {
          roots.push(node);
        }
      }
      return roots;
    }
  },

  async searchStructures(query: string, sex?: SexVariant, systemId?: string): Promise<SearchResultItem[]> {
    try {
      const params = new URLSearchParams({ q: query });
      if (sex) params.set('sex', sex);
      if (systemId) params.set('system_id', systemId);
      return await fetchApi<SearchResultItem[]>(`/api/structures/search?${params.toString()}`);
    } catch {
      const seed = await loadSeed();
      const q = query.trim().toLowerCase();
      return seed.structures
        .filter((s) => (!sex || s.sex_filter === 'both' || s.sex_filter === sex))
        .filter((s) => (!systemId || s.system_id === systemId))
        .map((s) => {
          const sys = seed.systems.find((x) => x.id === s.system_id);
          const reg = seed.regions.find((x) => x.id === s.region_id);
          const hay = `${s.name} ${s.latin_name ?? ''} ${(s.abbreviations ?? []).join(' ')} ${sys?.name ?? ''} ${reg?.name ?? ''} ${s.description}`.toLowerCase();
          const score = s.name.toLowerCase().startsWith(q)
            ? 90
            : s.name.toLowerCase().includes(q)
            ? 70
            : hay.includes(q)
            ? 40
            : 0;
          return {
            ...s,
            system_name: sys?.name ?? s.system_id,
            region_name: reg?.name ?? s.region_id,
            match_score: score,
          };
        })
        .filter((item) => item.match_score > 0)
        .sort((a, b) => b.match_score - a.match_score)
        .slice(0, 25);
    }
  },

  async getStructure(id: string): Promise<StructureDetail> {
    try {
      return await fetchApi<StructureDetail>(`/api/structures/${encodeURIComponent(id)}`);
    } catch {
      const seed = await loadSeed();
      const detail = buildDetailFromSeed(seed, id);
      if (!detail) throw new Error(`Structure ${id} not found`);
      return detail;
    }
  },

  async getStructureByMesh(meshKey: string): Promise<StructureDetail> {
    try {
      return await fetchApi<StructureDetail>(`/api/structures/by-mesh/${encodeURIComponent(meshKey)}`);
    } catch {
      const seed = await loadSeed();
      const match = seed.structures.find((s) => s.mesh_key === meshKey || s.id === meshKey);
      if (!match) throw new Error(`Mesh ${meshKey} not found`);
      return buildDetailFromSeed(seed, match.id)!;
    }
  },

  async getBookmarks(): Promise<BookmarkItem[]> {
    try {
      return await fetchApi<BookmarkItem[]>('/api/bookmarks');
    } catch {
      return JSON.parse(localStorage.getItem(LOCAL_BOOKMARKS_KEY) ?? '[]');
    }
  },

  async createBookmark(payload: { structure_id: string; label: string; notes?: string }): Promise<BookmarkItem> {
    try {
      return await fetchApi<BookmarkItem>('/api/bookmarks', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch {
      const existing: BookmarkItem[] = JSON.parse(localStorage.getItem(LOCAL_BOOKMARKS_KEY) ?? '[]');
      const created: BookmarkItem = {
        id: `bmk_${Date.now()}`,
        ...payload,
        created_at: new Date().toISOString(),
      };
      localStorage.setItem(LOCAL_BOOKMARKS_KEY, JSON.stringify([created, ...existing]));
      return created;
    }
  },

  async deleteBookmark(id: string): Promise<void> {
    try {
      await fetchApi<void>(`/api/bookmarks/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      const existing: BookmarkItem[] = JSON.parse(localStorage.getItem(LOCAL_BOOKMARKS_KEY) ?? '[]');
      localStorage.setItem(LOCAL_BOOKMARKS_KEY, JSON.stringify(existing.filter((b) => b.id !== id)));
    }
  },

  async getAnnotations(): Promise<AnnotationItem[]> {
    try {
      return await fetchApi<AnnotationItem[]>('/api/annotations');
    } catch {
      return JSON.parse(localStorage.getItem(LOCAL_ANNOTATIONS_KEY) ?? '[]');
    }
  },

  async createAnnotation(payload: {
    structure_id: string;
    title: string;
    body: string;
    world_position: [number, number, number];
    sex_variant: SexVariant;
  }): Promise<AnnotationItem> {
    try {
      return await fetchApi<AnnotationItem>('/api/annotations', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch {
      const existing: AnnotationItem[] = JSON.parse(localStorage.getItem(LOCAL_ANNOTATIONS_KEY) ?? '[]');
      const created: AnnotationItem = {
        id: `ann_${Date.now()}`,
        ...payload,
        created_at: new Date().toISOString(),
      };
      localStorage.setItem(LOCAL_ANNOTATIONS_KEY, JSON.stringify([created, ...existing]));
      return created;
    }
  },

  async deleteAnnotation(id: string): Promise<void> {
    try {
      await fetchApi<void>(`/api/annotations/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      const existing: AnnotationItem[] = JSON.parse(localStorage.getItem(LOCAL_ANNOTATIONS_KEY) ?? '[]');
      localStorage.setItem(LOCAL_ANNOTATIONS_KEY, JSON.stringify(existing.filter((a) => a.id !== id)));
    }
  },

  async getSavedViews(): Promise<SavedViewItem[]> {
    try {
      return await fetchApi<SavedViewItem[]>('/api/saved-views');
    } catch {
      return JSON.parse(localStorage.getItem(LOCAL_VIEWS_KEY) ?? '[]');
    }
  },

  async createSavedView(payload: Omit<SavedViewItem, 'id' | 'created_at'>): Promise<SavedViewItem> {
    try {
      return await fetchApi<SavedViewItem>('/api/saved-views', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch {
      const existing: SavedViewItem[] = JSON.parse(localStorage.getItem(LOCAL_VIEWS_KEY) ?? '[]');
      const created: SavedViewItem = {
        id: `view_${Date.now()}`,
        ...payload,
        created_at: new Date().toISOString(),
      };
      localStorage.setItem(LOCAL_VIEWS_KEY, JSON.stringify([created, ...existing]));
      return created;
    }
  },
};
