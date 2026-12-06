from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.db.session import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class AnatomicalSystem(Base):
    __tablename__ = "anatomical_systems"

    id = Column(String(64), primary_key=True)
    name = Column(String(128), nullable=False)
    description = Column(Text, nullable=False)
    accent_color = Column(String(16), nullable=False)
    display_order = Column(Integer, nullable=False, default=0)


class BodyRegion(Base):
    __tablename__ = "body_regions"

    id = Column(String(64), primary_key=True)
    name = Column(String(128), nullable=False)
    parent_region_id = Column(String(64), ForeignKey("body_regions.id"), nullable=True)
    description = Column(Text, nullable=False)
    camera_target = Column(JSON, nullable=False)
    camera_offset = Column(JSON, nullable=False)
    display_order = Column(Integer, nullable=False, default=0)


class AnatomicalAsset(Base):
    __tablename__ = "anatomical_assets"

    id = Column(String(64), primary_key=True)
    filename = Column(String(255), nullable=False)
    format = Column(String(32), nullable=False, default="glb")
    compression = Column(String(64), nullable=False, default="EXT_meshopt_compression")
    resolution = Column(String(64), nullable=False, default="macroscopic")
    sex_variant = Column(String(16), nullable=False, default="unisex")
    source_name = Column(String(255), nullable=False)
    source_url = Column(Text, nullable=False)
    license_name = Column(String(128), nullable=False)
    license_url = Column(Text, nullable=False)
    attribution_text = Column(Text, nullable=False)
    validation_status = Column(String(64), nullable=False, default="verified")
    notes = Column(Text, nullable=True)


class AnatomicalStructure(Base):
    __tablename__ = "anatomical_structures"

    id = Column(String(128), primary_key=True)
    name = Column(String(255), nullable=False, index=True)
    latin_name = Column(String(255), nullable=True, index=True)
    abbreviations = Column(JSON, nullable=False, default=list)
    classification = Column(String(128), nullable=False)
    system_id = Column(String(64), ForeignKey("anatomical_systems.id"), nullable=False, index=True)
    region_id = Column(String(64), ForeignKey("body_regions.id"), nullable=False, index=True)
    parent_id = Column(String(128), ForeignKey("anatomical_structures.id"), nullable=True, index=True)
    asset_id = Column(String(64), ForeignKey("anatomical_assets.id"), nullable=True)
    mesh_key = Column(String(128), nullable=True, index=True)
    proxy_mesh_key = Column(String(128), nullable=True)
    has_dedicated_mesh = Column(Boolean, nullable=False, default=False)
    detail_level = Column(String(32), nullable=False, default="macroscopic")
    sex_filter = Column(String(16), nullable=False, default="both")
    layer_depth = Column(Integer, nullable=False, default=2)
    color_hex = Column(String(16), nullable=False, default="#cbd5e1")
    location = Column(Text, nullable=False)
    description = Column(Text, nullable=False)
    primary_function = Column(Text, nullable=False)
    origin = Column(JSON, nullable=False, default=list)
    insertion = Column(JSON, nullable=False, default=list)
    articulations = Column(JSON, nullable=False, default=list)
    innervation = Column(JSON, nullable=False, default=list)
    blood_supply = Column(JSON, nullable=False, default=list)
    clinical_relevance = Column(Text, nullable=True)
    camera_target = Column(JSON, nullable=True)
    camera_offset = Column(JSON, nullable=True)
    anchor_male = Column(JSON, nullable=True)
    anchor_female = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)

    system = relationship("AnatomicalSystem", lazy="joined")
    region = relationship("BodyRegion", lazy="joined")
    asset = relationship("AnatomicalAsset", lazy="joined")


class AnatomicalRelationship(Base):
    __tablename__ = "anatomical_relationships"
    __table_args__ = (
        UniqueConstraint("source_id", "target_id", "relationship_type", name="uq_rel_triplet"),
    )

    id = Column(Integer, primary_key=True, autoincrement=True)
    source_id = Column(String(128), ForeignKey("anatomical_structures.id"), nullable=False, index=True)
    target_id = Column(String(128), ForeignKey("anatomical_structures.id"), nullable=False, index=True)
    relationship_type = Column(String(64), nullable=False)
    notes = Column(Text, nullable=True)


class User(Base):
    __tablename__ = "users"

    id = Column(String(64), primary_key=True)
    username = Column(String(128), unique=True, nullable=False)
    display_name = Column(String(255), nullable=True)
    role = Column(String(32), nullable=False, default="researcher")
    preferences = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)


class AnatomicalAnnotation(Base):
    __tablename__ = "anatomical_annotations"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=True)
    structure_id = Column(String(128), ForeignKey("anatomical_structures.id"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    world_position = Column(JSON, nullable=False)
    sex_variant = Column(String(16), nullable=False, default="male")
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)


class Bookmark(Base):
    __tablename__ = "bookmarks"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=True)
    structure_id = Column(String(128), ForeignKey("anatomical_structures.id"), nullable=False, index=True)
    label = Column(String(255), nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)


class SavedView(Base):
    __tablename__ = "saved_views"

    id = Column(String(64), primary_key=True)
    user_id = Column(String(64), ForeignKey("users.id"), nullable=True)
    name = Column(String(255), nullable=False)
    sex_variant = Column(String(16), nullable=False, default="male")
    visualization_mode = Column(String(64), nullable=False, default="full_body")
    camera_position = Column(JSON, nullable=False)
    camera_target = Column(JSON, nullable=False)
    visible_systems = Column(JSON, nullable=False)
    hidden_meshes = Column(JSON, nullable=False, default=list)
    isolated_mesh = Column(String(128), nullable=True)
    explode_factor = Column(Float, nullable=False, default=0.0)
    clipping_state = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), nullable=False, default=_utcnow)
