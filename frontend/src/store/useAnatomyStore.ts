import { create } from 'zustand';
import { anatomyApi } from '../services/api';
import type { RenderingStyle } from '../utils/tissueMaterials';
import type {
  AnatomicalAsset,
  AnatomicalSystem,
  AnnotationItem,
  BodyRegion,
  BookmarkItem,
  ClippingAxis,
  MeshSpatialInfo,
  SavedViewItem,
  SexVariant,
  StructureDetail,
  StructureSummary,
  StructureTreeNode,
  VisualizationMode,
} from '../types/anatomy';

export type CameraPreset = 'anterior' | 'posterior' | 'left_lateral' | 'right_lateral' | 'superior';

interface CameraCommand {
  position: [number, number, number];
  target: [number, number, number];
  nonce: number;
}

const ALL_SYSTEM_IDS = [
  'skeletal',
  'muscular',
  'nervous',
  'cardiovascular',
  'respiratory',
  'digestive',
  'urinary',
  'reproductive',
  'integumentary',
  'endocrine',
  'lymphatic',
  'sensory',
];

function defaultVisibleSystems(): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const id of ALL_SYSTEM_IDS) {
    // Start with integumentary semi-visible or toggled cleanly so internal musculature/skeleton shine immediately, or skin at 0.25
    map[id] = true;
  }
  return map;
}

function defaultSystemOpacities(): Record<string, number> {
  const map: Record<string, number> = {};
  for (const id of ALL_SYSTEM_IDS) {
    map[id] = id === 'integumentary' ? 0.22 : 1.0;
  }
  return map;
}

interface AnatomyState {
  loadingData: boolean;
  loadingModel: boolean;
  modelProgress: number;
  modelError: string | null;
  backendOnline: boolean;

  sex: SexVariant;
  visualizationMode: VisualizationMode;
  renderingStyle: RenderingStyle;
  systems: AnatomicalSystem[];
  regions: BodyRegion[];
  assets: AnatomicalAsset[];
  structures: StructureSummary[];
  structureTree: StructureTreeNode[];

  visibleSystems: Record<string, boolean>;
  systemOpacities: Record<string, number>;
  meshOpacities: Record<string, number>;
  hiddenMeshes: string[];
  isolatedMeshKey: string | null;

  hoveredMeshKey: string | null;
  hoveredStructure: StructureSummary | null;
  selectedStructure: StructureDetail | null;
  selectedRegionId: string | null;

  layerDepthMin: number; // 0 = show skin onward, 1 = peel skin, 2 = peel superficial muscles, 3 = deep core
  explodeFactor: number;
  clipping: {
    enabled: boolean;
    axis: ClippingAxis;
    offset: number;
    flipped: boolean;
  };

  showLabels: boolean;
  showJointMarkers: boolean;
  measurementMode: boolean;
  measurePoints: [number, number, number][];
  annotationMode: boolean;
  pendingAnnotationPoint: [number, number, number] | null;

  meshSpatialMap: Record<string, MeshSpatialInfo>;
  cameraCommand: CameraCommand | null;

  bookmarks: BookmarkItem[];
  annotations: AnnotationItem[];
  savedViews: SavedViewItem[];

  // Actions
  initialize: () => Promise<void>;
  setSex: (sex: SexVariant) => Promise<void>;
  setLoadingModel: (loading: boolean, progress?: number, error?: string | null) => void;
  registerMeshSpatialMap: (map: Record<string, MeshSpatialInfo>) => void;

  setVisualizationMode: (mode: VisualizationMode) => void;
  setRenderingStyle: (style: RenderingStyle) => void;
  toggleSystem: (systemId: string) => void;
  setSystemVisibility: (systemId: string, visible: boolean) => void;
  setSystemOpacity: (systemId: string, opacity: number) => void;
  setMeshOpacity: (meshKey: string, opacity: number) => void;
  setLayerDepthMin: (depth: number) => void;
  setExplodeFactor: (factor: number) => void;
  setClipping: (partial: Partial<AnatomyState['clipping']>) => void;

  setHoveredMesh: (meshKey: string | null) => void;
  selectStructureById: (id: string, focusCamera?: boolean) => Promise<void>;
  selectStructureByMesh: (meshKey: string, focusCamera?: boolean) => Promise<void>;
  selectRegion: (regionId: string) => void;
  clearSelection: () => void;

  hideMesh: (meshKey: string) => void;
  showMesh: (meshKey: string) => void;
  showAllMeshes: () => void;
  isolateMesh: (meshKey: string | null) => void;

  setCameraPreset: (preset: CameraPreset) => void;
  focusOnTarget: (target: [number, number, number], position: [number, number, number]) => void;
  resetView: () => void;

  toggleLabels: () => void;
  toggleJointMarkers: () => void;
  toggleMeasurementMode: () => void;
  addMeasurePoint: (pt: [number, number, number]) => void;
  clearMeasurePoints: () => void;

  toggleAnnotationMode: () => void;
  setPendingAnnotationPoint: (pt: [number, number, number] | null) => void;

  addBookmark: (structureId: string, label: string, notes?: string) => Promise<void>;
  removeBookmark: (id: string) => Promise<void>;
  addAnnotation: (title: string, body: string, point: [number, number, number]) => Promise<void>;
  removeAnnotation: (id: string) => Promise<void>;
  saveCurrentView: (name: string, cameraPos: [number, number, number], cameraTarget: [number, number, number]) => Promise<void>;
  applySavedView: (view: SavedViewItem) => void;
}

const DEFAULT_CAMERA_TARGET: [number, number, number] = [0, 0.9, 0];
const DEFAULT_CAMERA_POSITION: [number, number, number] = [0, 1.05, 2.35];

export const useAnatomyStore = create<AnatomyState>((set, get) => ({
  loadingData: true,
  loadingModel: true,
  modelProgress: 0,
  modelError: null,
  backendOnline: false,

  sex: 'male',
  visualizationMode: 'full_body',
  renderingStyle: 'realistic',
  systems: [],
  regions: [],
  assets: [],
  structures: [],
  structureTree: [],

  visibleSystems: defaultVisibleSystems(),
  systemOpacities: defaultSystemOpacities(),
  meshOpacities: {},
  hiddenMeshes: [],
  isolatedMeshKey: null,

  hoveredMeshKey: null,
  hoveredStructure: null,
  selectedStructure: null,
  selectedRegionId: null,

  layerDepthMin: 0,
  explodeFactor: 0,
  clipping: {
    enabled: false,
    axis: 'sagittal',
    offset: 0,
    flipped: false,
  },

  showLabels: false,
  showJointMarkers: true,
  measurementMode: false,
  measurePoints: [],
  annotationMode: false,
  pendingAnnotationPoint: null,

  meshSpatialMap: {},
  cameraCommand: null,

  bookmarks: [],
  annotations: [],
  savedViews: [],

  initialize: async () => {
    set({ loadingData: true });
    const sex = get().sex;
    const [systems, regions, assets, structures, structureTree, bookmarks, annotations, savedViews] =
      await Promise.all([
        anatomyApi.getSystems(),
        anatomyApi.getRegions(),
        anatomyApi.getAssets(),
        anatomyApi.getStructures(sex),
        anatomyApi.getStructureTree(sex),
        anatomyApi.getBookmarks(),
        anatomyApi.getAnnotations(),
        anatomyApi.getSavedViews(),
      ]);

    set({
      loadingData: false,
      backendOnline: anatomyApi.isBackendOnline(),
      systems,
      regions,
      assets,
      structures,
      structureTree,
      bookmarks,
      annotations,
      savedViews,
    });
  },

  setSex: async (sex) => {
    set({ sex, loadingModel: true, modelProgress: 0, selectedStructure: null, isolatedMeshKey: null });
    const [structures, structureTree] = await Promise.all([
      anatomyApi.getStructures(sex),
      anatomyApi.getStructureTree(sex),
    ]);
    set({ structures, structureTree });
  },

  setLoadingModel: (loadingModel, modelProgress = 100, modelError = null) =>
    set({ loadingModel, modelProgress, modelError }),

  registerMeshSpatialMap: (meshSpatialMap) => set({ meshSpatialMap }),

  setRenderingStyle: (renderingStyle) => set({ renderingStyle }),

  setVisualizationMode: (mode) => {
    const visible = defaultVisibleSystems();
    const opacities = defaultSystemOpacities();
    let layerDepthMin = 0;
    let explodeFactor = 0;
    let clipping = { ...get().clipping, enabled: false };

    if (mode === 'full_body') {
      opacities.integumentary = 0.22;
    } else if (mode === 'skeletal') {
      for (const id of ALL_SYSTEM_IDS) visible[id] = id === 'skeletal';
    } else if (mode === 'muscular') {
      for (const id of ALL_SYSTEM_IDS) visible[id] = id === 'muscular' || id === 'skeletal';
      opacities.skeletal = 0.55;
    } else if (mode === 'nervous') {
      for (const id of ALL_SYSTEM_IDS) visible[id] = id === 'nervous' || id === 'skeletal' || id === 'sensory';
      opacities.skeletal = 0.18;
    } else if (mode === 'organ') {
      for (const id of ALL_SYSTEM_IDS) {
        visible[id] = ['cardiovascular', 'respiratory', 'digestive', 'urinary', 'reproductive', 'endocrine', 'lymphatic', 'skeletal'].includes(id);
      }
      opacities.skeletal = 0.16;
    } else if (mode === 'vascular') {
      for (const id of ALL_SYSTEM_IDS) visible[id] = id === 'cardiovascular' || id === 'skeletal';
      opacities.skeletal = 0.14;
    } else if (mode === 'layer') {
      opacities.integumentary = 1.0;
      layerDepthMin = 0;
    } else if (mode === 'sectional') {
      opacities.integumentary = 0.75;
      clipping = { ...clipping, enabled: true };
    } else if (mode === 'exploded') {
      opacities.integumentary = 0.15;
      explodeFactor = 0.55;
    } else if (mode === 'microscopic') {
      for (const id of ALL_SYSTEM_IDS) visible[id] = ['respiratory', 'urinary', 'digestive', 'skeletal', 'muscular'].includes(id);
      opacities.skeletal = 0.35;
    }

    set({
      visualizationMode: mode,
      visibleSystems: visible,
      systemOpacities: opacities,
      layerDepthMin,
      explodeFactor,
      clipping,
      isolatedMeshKey: null,
    });
  },

  toggleSystem: (systemId) =>
    set((state) => ({
      visibleSystems: {
        ...state.visibleSystems,
        [systemId]: !state.visibleSystems[systemId],
      },
    })),

  setSystemVisibility: (systemId, visible) =>
    set((state) => ({
      visibleSystems: { ...state.visibleSystems, [systemId]: visible },
    })),

  setSystemOpacity: (systemId, opacity) =>
    set((state) => ({
      systemOpacities: { ...state.systemOpacities, [systemId]: opacity },
    })),

  setMeshOpacity: (meshKey, opacity) =>
    set((state) => ({
      meshOpacities: { ...state.meshOpacities, [meshKey]: opacity },
    })),

  setLayerDepthMin: (layerDepthMin) => set({ layerDepthMin }),
  setExplodeFactor: (explodeFactor) => set({ explodeFactor }),
  setClipping: (partial) => set((state) => ({ clipping: { ...state.clipping, ...partial } })),

  setHoveredMesh: (meshKey) => {
    if (!meshKey) {
      set({ hoveredMeshKey: null, hoveredStructure: null });
      return;
    }
    const found =
      get().structures.find((s) => s.mesh_key === meshKey || s.id === meshKey) ?? null;
    set({ hoveredMeshKey: meshKey, hoveredStructure: found });
  },

  selectStructureById: async (id, focusCamera = true) => {
    try {
      const detail = await anatomyApi.getStructure(id);
      const effectiveMesh = detail.mesh_key ?? detail.proxy_mesh_key ?? null;

      // Ensure the structure's system is visible and not hidden
      set((state) => ({
        selectedStructure: detail,
        selectedRegionId: detail.region_id,
        visibleSystems: {
          ...state.visibleSystems,
          [detail.system_id]: true,
        },
        hiddenMeshes: effectiveMesh
          ? state.hiddenMeshes.filter((m) => m !== effectiveMesh)
          : state.hiddenMeshes,
      }));

      if (focusCamera) {
        const spatial = effectiveMesh ? get().meshSpatialMap[effectiveMesh] : undefined;
        if (detail.camera_target && detail.camera_offset) {
          get().focusOnTarget(detail.camera_target, detail.camera_offset);
        } else if (spatial) {
          const maxDim = Math.max(spatial.size[0], spatial.size[1], spatial.size[2], 0.14);
          const dist = Math.min(Math.max(maxDim * 2.2, 0.28), 1.45);
          get().focusOnTarget(spatial.center, [
            spatial.center[0] + dist * 0.45,
            spatial.center[1] + dist * 0.2,
            spatial.center[2] + dist,
          ]);
        } else if (detail.region) {
          get().focusOnTarget(detail.region.camera_target, detail.region.camera_offset);
        }
      }
    } catch (err) {
      console.error('Failed to select structure:', err);
    }
  },

  selectStructureByMesh: async (meshKey, focusCamera = true) => {
    try {
      const detail = await anatomyApi.getStructureByMesh(meshKey);
      await get().selectStructureById(detail.id, focusCamera);
    } catch {
      const fallback = get().structures.find((s) => s.mesh_key === meshKey || s.id === meshKey);
      if (fallback) {
        await get().selectStructureById(fallback.id, focusCamera);
      }
    }
  },

  selectRegion: (regionId) => {
    const region = get().regions.find((r) => r.id === regionId);
    set({ selectedRegionId: regionId });
    if (region) {
      get().focusOnTarget(region.camera_target, region.camera_offset);
    }
  },

  clearSelection: () => set({ selectedStructure: null }),

  hideMesh: (meshKey) =>
    set((state) => ({
      hiddenMeshes: state.hiddenMeshes.includes(meshKey)
        ? state.hiddenMeshes
        : [...state.hiddenMeshes, meshKey],
    })),

  showMesh: (meshKey) =>
    set((state) => ({
      hiddenMeshes: state.hiddenMeshes.filter((m) => m !== meshKey),
    })),

  showAllMeshes: () => set({ hiddenMeshes: [], isolatedMeshKey: null }),

  isolateMesh: (meshKey) => set({ isolatedMeshKey: meshKey }),

  setCameraPreset: (preset) => {
    const target: [number, number, number] = [0, 0.9, 0];
    const positions: Record<CameraPreset, [number, number, number]> = {
      anterior: [0, 1.0, 2.35],
      posterior: [0, 1.0, -2.35],
      left_lateral: [2.35, 1.0, 0],
      right_lateral: [-2.35, 1.0, 0],
      superior: [0, 3.1, 0.15],
    };
    get().focusOnTarget(target, positions[preset]);
  },

  focusOnTarget: (target, position) =>
    set((state) => ({
      cameraCommand: {
        target,
        position,
        nonce: (state.cameraCommand?.nonce ?? 0) + 1,
      },
    })),

  resetView: () => {
    set({
      visualizationMode: 'full_body',
      visibleSystems: defaultVisibleSystems(),
      systemOpacities: defaultSystemOpacities(),
      meshOpacities: {},
      hiddenMeshes: [],
      isolatedMeshKey: null,
      selectedStructure: null,
      selectedRegionId: null,
      layerDepthMin: 0,
      explodeFactor: 0,
      clipping: { enabled: false, axis: 'sagittal', offset: 0, flipped: false },
      measurePoints: [],
    });
    get().focusOnTarget(DEFAULT_CAMERA_TARGET, DEFAULT_CAMERA_POSITION);
  },

  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  toggleJointMarkers: () => set((s) => ({ showJointMarkers: !s.showJointMarkers })),
  toggleMeasurementMode: () =>
    set((s) => ({ measurementMode: !s.measurementMode, annotationMode: false, measurePoints: [] })),
  addMeasurePoint: (pt) =>
    set((s) => ({
      measurePoints: s.measurePoints.length >= 2 ? [pt] : [...s.measurePoints, pt],
    })),
  clearMeasurePoints: () => set({ measurePoints: [] }),

  toggleAnnotationMode: () =>
    set((s) => ({
      annotationMode: !s.annotationMode,
      measurementMode: false,
      pendingAnnotationPoint: null,
    })),
  setPendingAnnotationPoint: (pt) => set({ pendingAnnotationPoint: pt }),

  addBookmark: async (structureId, label, notes) => {
    const created = await anatomyApi.createBookmark({ structure_id: structureId, label, notes });
    set((s) => ({ bookmarks: [created, ...s.bookmarks] }));
  },

  removeBookmark: async (id) => {
    await anatomyApi.deleteBookmark(id);
    set((s) => ({ bookmarks: s.bookmarks.filter((b) => b.id !== id) }));
  },

  addAnnotation: async (title, body, point) => {
    const structureId = get().selectedStructure?.id ?? 'human_body';
    const created = await anatomyApi.createAnnotation({
      structure_id: structureId,
      title,
      body,
      world_position: point,
      sex_variant: get().sex,
    });
    set((s) => ({
      annotations: [created, ...s.annotations],
      pendingAnnotationPoint: null,
      annotationMode: false,
    }));
  },

  removeAnnotation: async (id) => {
    await anatomyApi.deleteAnnotation(id);
    set((s) => ({ annotations: s.annotations.filter((a) => a.id !== id) }));
  },

  saveCurrentView: async (name, cameraPos, cameraTarget) => {
    const state = get();
    const visibleList = Object.entries(state.visibleSystems)
      .filter(([, v]) => v)
      .map(([k]) => k);
    const created = await anatomyApi.createSavedView({
      name,
      sex_variant: state.sex,
      visualization_mode: state.visualizationMode,
      camera_position: cameraPos,
      camera_target: cameraTarget,
      visible_systems: visibleList,
      hidden_meshes: state.hiddenMeshes,
      isolated_mesh: state.isolatedMeshKey,
      explode_factor: state.explodeFactor,
      clipping_state: state.clipping,
    });
    set((s) => ({ savedViews: [created, ...s.savedViews] }));
  },

  applySavedView: (view) => {
    const visible: Record<string, boolean> = {};
    for (const id of ALL_SYSTEM_IDS) {
      visible[id] = view.visible_systems.includes(id);
    }
    set({
      visibleSystems: visible,
      hiddenMeshes: view.hidden_meshes,
      isolatedMeshKey: view.isolated_mesh ?? null,
      explodeFactor: view.explode_factor,
    });
    get().focusOnTarget(view.camera_target, view.camera_position);
  },
}));
