export type SexVariant = 'male' | 'female';

export type VisualizationMode =
  | 'full_body'
  | 'skeletal'
  | 'muscular'
  | 'nervous'
  | 'organ'
  | 'vascular'
  | 'layer'
  | 'sectional'
  | 'exploded'
  | 'microscopic';

export type ClippingAxis = 'sagittal' | 'coronal' | 'transverse';

export interface AnatomicalSystem {
  id: string;
  name: string;
  description: string;
  accent_color: string;
  display_order: number;
}

export interface BodyRegion {
  id: string;
  name: string;
  parent_region_id: string | null;
  description: string;
  camera_target: [number, number, number];
  camera_offset: [number, number, number];
  display_order: number;
}

export interface AnatomicalAsset {
  id: string;
  filename: string;
  format: string;
  compression: string;
  resolution: string;
  sex_variant: string;
  source_name: string;
  source_url: string;
  license_name: string;
  license_url: string;
  attribution_text: string;
  validation_status: string;
  notes?: string | null;
}

export interface StructureSummary {
  id: string;
  name: string;
  latin_name?: string | null;
  abbreviations: string[];
  classification: string;
  system_id: string;
  region_id: string;
  parent_id?: string | null;
  mesh_key?: string | null;
  proxy_mesh_key?: string | null;
  has_dedicated_mesh: boolean;
  detail_level: string;
  sex_filter: string;
  layer_depth: number;
  color_hex: string;
  location: string;
}

export interface RelatedStructure {
  id: string;
  name: string;
  latin_name?: string | null;
  system_id: string;
  region_id: string;
  mesh_key?: string | null;
  proxy_mesh_key?: string | null;
  has_dedicated_mesh: boolean;
  relationship_type: string;
  notes?: string | null;
}

export interface StructureDetail extends StructureSummary {
  description: string;
  primary_function: string;
  origin: string[];
  insertion: string[];
  articulations: string[];
  innervation: string[];
  blood_supply: string[];
  clinical_relevance?: string | null;
  camera_target?: [number, number, number] | null;
  camera_offset?: [number, number, number] | null;
  anchor_male?: [number, number, number] | null;
  anchor_female?: [number, number, number] | null;
  system?: AnatomicalSystem | null;
  region?: BodyRegion | null;
  asset?: AnatomicalAsset | null;
  ancestors: StructureSummary[];
  children: StructureSummary[];
  related: RelatedStructure[];
}

export interface StructureTreeNode {
  id: string;
  name: string;
  latin_name?: string | null;
  system_id: string;
  region_id: string;
  parent_id?: string | null;
  mesh_key?: string | null;
  proxy_mesh_key?: string | null;
  has_dedicated_mesh: boolean;
  detail_level: string;
  sex_filter: string;
  children: StructureTreeNode[];
}

export interface SearchResultItem extends StructureSummary {
  system_name: string;
  region_name: string;
  match_score: number;
}

export interface BookmarkItem {
  id: string;
  structure_id: string;
  label: string;
  notes?: string | null;
  created_at: string;
}

export interface AnnotationItem {
  id: string;
  structure_id: string;
  title: string;
  body: string;
  world_position: [number, number, number];
  sex_variant: string;
  created_at: string;
}

export interface SavedViewItem {
  id: string;
  name: string;
  sex_variant: string;
  visualization_mode: string;
  camera_position: [number, number, number];
  camera_target: [number, number, number];
  visible_systems: string[];
  hidden_meshes: string[];
  isolated_mesh?: string | null;
  explode_factor: number;
  clipping_state: Record<string, unknown>;
  created_at: string;
}

export interface MeshSpatialInfo {
  meshKey: string;
  center: [number, number, number];
  size: [number, number, number];
  triangles: number;
}
