from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict


class SystemSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    description: str
    accent_color: str
    display_order: int


class RegionSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    parent_region_id: Optional[str] = None
    description: str
    camera_target: list[float]
    camera_offset: list[float]
    display_order: int


class AssetSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    filename: str
    format: str
    compression: str
    resolution: str
    sex_variant: str
    source_name: str
    source_url: str
    license_name: str
    license_url: str
    attribution_text: str
    validation_status: str
    notes: Optional[str] = None


class StructureSummarySchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    name: str
    latin_name: Optional[str] = None
    abbreviations: list[str]
    classification: str
    system_id: str
    region_id: str
    parent_id: Optional[str] = None
    mesh_key: Optional[str] = None
    proxy_mesh_key: Optional[str] = None
    has_dedicated_mesh: bool
    detail_level: str
    sex_filter: str
    layer_depth: int
    color_hex: str
    location: str


class RelatedStructureSchema(BaseModel):
    id: str
    name: str
    latin_name: Optional[str] = None
    system_id: str
    region_id: str
    mesh_key: Optional[str] = None
    proxy_mesh_key: Optional[str] = None
    has_dedicated_mesh: bool
    relationship_type: str
    notes: Optional[str] = None


class StructureDetailSchema(StructureSummarySchema):
    description: str
    primary_function: str
    origin: list[str]
    insertion: list[str]
    articulations: list[str]
    innervation: list[str]
    blood_supply: list[str]
    clinical_relevance: Optional[str] = None
    camera_target: Optional[list[float]] = None
    camera_offset: Optional[list[float]] = None
    anchor_male: Optional[list[float]] = None
    anchor_female: Optional[list[float]] = None
    system: Optional[SystemSchema] = None
    region: Optional[RegionSchema] = None
    asset: Optional[AssetSchema] = None
    ancestors: list[StructureSummarySchema] = []
    children: list[StructureSummarySchema] = []
    related: list[RelatedStructureSchema] = []


class StructureTreeNode(BaseModel):
    id: str
    name: str
    latin_name: Optional[str] = None
    system_id: str
    region_id: str
    parent_id: Optional[str] = None
    mesh_key: Optional[str] = None
    proxy_mesh_key: Optional[str] = None
    has_dedicated_mesh: bool
    detail_level: str
    sex_filter: str
    children: list["StructureTreeNode"] = []


class SearchResultItem(StructureSummarySchema):
    system_name: str
    region_name: str
    match_score: float


class BookmarkCreate(BaseModel):
    structure_id: str
    label: str
    notes: Optional[str] = None


class BookmarkSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    structure_id: str
    label: str
    notes: Optional[str] = None
    created_at: datetime


class AnnotationCreate(BaseModel):
    structure_id: str
    title: str
    body: str
    world_position: list[float]
    sex_variant: str = "male"


class AnnotationSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    structure_id: str
    title: str
    body: str
    world_position: list[float]
    sex_variant: str
    created_at: datetime


class SavedViewCreate(BaseModel):
    name: str
    sex_variant: str = "male"
    visualization_mode: str = "full_body"
    camera_position: list[float]
    camera_target: list[float]
    visible_systems: list[str]
    hidden_meshes: list[str] = []
    isolated_mesh: Optional[str] = None
    explode_factor: float = 0.0
    clipping_state: dict[str, Any] = {}


class SavedViewSchema(SavedViewCreate):
    model_config = ConfigDict(from_attributes=True)
    id: str
    created_at: datetime


class PreferencesUpdate(BaseModel):
    preferences: dict[str, Any]
