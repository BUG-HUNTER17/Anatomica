from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.data.seed import new_id
from app.db.session import get_db
from app.models.anatomy import (
    AnatomicalAnnotation,
    AnatomicalAsset,
    AnatomicalRelationship,
    AnatomicalStructure,
    AnatomicalSystem,
    BodyRegion,
    Bookmark,
    SavedView,
    User,
)
from app.schemas.anatomy import (
    AnnotationCreate,
    AnnotationSchema,
    AssetSchema,
    BookmarkCreate,
    BookmarkSchema,
    PreferencesUpdate,
    RegionSchema,
    RelatedStructureSchema,
    SavedViewCreate,
    SavedViewSchema,
    SearchResultItem,
    StructureDetailSchema,
    StructureSummarySchema,
    StructureTreeNode,
    SystemSchema,
)

router = APIRouter(prefix="/api", tags=["anatomy"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    count = db.query(AnatomicalStructure).count()
    return {"status": "ok", "structures_indexed": count}


@router.get("/systems", response_model=list[SystemSchema])
def list_systems(db: Session = Depends(get_db)):
    return db.scalars(select(AnatomicalSystem).order_by(AnatomicalSystem.display_order)).all()


@router.get("/regions", response_model=list[RegionSchema])
def list_regions(db: Session = Depends(get_db)):
    return db.scalars(select(BodyRegion).order_by(BodyRegion.display_order)).all()


@router.get("/assets", response_model=list[AssetSchema])
def list_assets(db: Session = Depends(get_db)):
    return db.scalars(select(AnatomicalAsset)).all()


@router.get("/structures", response_model=list[StructureSummarySchema])
def list_structures(
    system_id: Optional[str] = None,
    region_id: Optional[str] = None,
    sex: Optional[str] = None,
    parent_id: Optional[str] = None,
    detail_level: Optional[str] = None,
    db: Session = Depends(get_db),
):
    stmt = select(AnatomicalStructure)
    if system_id:
        stmt = stmt.where(AnatomicalStructure.system_id == system_id)
    if region_id:
        stmt = stmt.where(AnatomicalStructure.region_id == region_id)
    if sex in {"male", "female"}:
        stmt = stmt.where(or_(AnatomicalStructure.sex_filter == "both", AnatomicalStructure.sex_filter == sex))
    if parent_id is not None:
        stmt = stmt.where(AnatomicalStructure.parent_id == parent_id)
    if detail_level:
        stmt = stmt.where(AnatomicalStructure.detail_level == detail_level)
    stmt = stmt.order_by(AnatomicalStructure.layer_depth, AnatomicalStructure.name)
    return db.scalars(stmt).all()


@router.get("/structures/tree", response_model=list[StructureTreeNode])
def get_structure_tree(
    sex: Optional[str] = None,
    db: Session = Depends(get_db),
):
    stmt = select(AnatomicalStructure).order_by(AnatomicalStructure.layer_depth, AnatomicalStructure.name)
    if sex in {"male", "female"}:
        stmt = stmt.where(or_(AnatomicalStructure.sex_filter == "both", AnatomicalStructure.sex_filter == sex))
    rows = db.scalars(stmt).all()

    nodes: dict[str, StructureTreeNode] = {}
    for r in rows:
        nodes[r.id] = StructureTreeNode(
            id=r.id,
            name=r.name,
            latin_name=r.latin_name,
            system_id=r.system_id,
            region_id=r.region_id,
            parent_id=r.parent_id,
            mesh_key=r.mesh_key,
            proxy_mesh_key=r.proxy_mesh_key,
            has_dedicated_mesh=r.has_dedicated_mesh,
            detail_level=r.detail_level,
            sex_filter=r.sex_filter,
            children=[],
        )

    roots: list[StructureTreeNode] = []
    for node in nodes.values():
        if node.parent_id and node.parent_id in nodes:
            nodes[node.parent_id].children.append(node)
        else:
            roots.append(node)
    return roots


@router.get("/structures/search", response_model=list[SearchResultItem])
def search_structures(
    q: str = Query(..., min_length=1, max_length=120),
    system_id: Optional[str] = None,
    sex: Optional[str] = None,
    limit: int = Query(25, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query_norm = q.strip().lower()
    stmt = select(AnatomicalStructure)
    if system_id:
        stmt = stmt.where(AnatomicalStructure.system_id == system_id)
    if sex in {"male", "female"}:
        stmt = stmt.where(or_(AnatomicalStructure.sex_filter == "both", AnatomicalStructure.sex_filter == sex))

    rows = db.scalars(stmt).all()
    scored: list[tuple[float, AnatomicalStructure]] = []

    for row in rows:
        score = 0.0
        name_l = row.name.lower()
        latin_l = (row.latin_name or "").lower()
        abbrs = [a.lower() for a in (row.abbreviations or [])]
        sys_name = (row.system.name if row.system else row.system_id).lower()
        reg_name = (row.region.name if row.region else row.region_id).lower()
        desc_l = (row.description or "").lower()
        loc_l = (row.location or "").lower()

        if name_l == query_norm or latin_l == query_norm or query_norm in abbrs:
            score = 100.0
        elif name_l.startswith(query_norm) or latin_l.startswith(query_norm):
            score = 85.0
        elif query_norm in name_l:
            score = 70.0
        elif query_norm in latin_l:
            score = 65.0
        elif any(query_norm in a for a in abbrs):
            score = 60.0
        elif query_norm in sys_name or query_norm in reg_name:
            score = 45.0
        elif query_norm in loc_l or query_norm in desc_l:
            score = 30.0
        else:
            # Token match fallback
            tokens = [t for t in query_norm.split() if len(t) >= 2]
            if tokens and all(t in f"{name_l} {latin_l} {sys_name} {reg_name} {desc_l}" for t in tokens):
                score = 25.0

        if score > 0:
            if row.has_dedicated_mesh:
                score += 2.0
            scored.append((score, row))

    scored.sort(key=lambda pair: (-pair[0], pair[1].name))
    results: list[SearchResultItem] = []
    for score, r in scored[:limit]:
        results.append(
            SearchResultItem(
                id=r.id,
                name=r.name,
                latin_name=r.latin_name,
                abbreviations=r.abbreviations or [],
                classification=r.classification,
                system_id=r.system_id,
                region_id=r.region_id,
                parent_id=r.parent_id,
                mesh_key=r.mesh_key,
                proxy_mesh_key=r.proxy_mesh_key,
                has_dedicated_mesh=r.has_dedicated_mesh,
                detail_level=r.detail_level,
                sex_filter=r.sex_filter,
                layer_depth=r.layer_depth,
                color_hex=r.color_hex,
                location=r.location,
                system_name=r.system.name if r.system else r.system_id,
                region_name=r.region.name if r.region else r.region_id,
                match_score=score,
            )
        )
    return results


def _build_structure_detail(db: Session, row: AnatomicalStructure) -> StructureDetailSchema:
    ancestors: list[StructureSummarySchema] = []
    cursor_parent_id = row.parent_id
    visited = {row.id}
    while cursor_parent_id and cursor_parent_id not in visited:
        visited.add(cursor_parent_id)
        parent = db.get(AnatomicalStructure, cursor_parent_id)
        if not parent:
            break
        ancestors.append(StructureSummarySchema.model_validate(parent))
        cursor_parent_id = parent.parent_id
    ancestors.reverse()

    children = db.scalars(
        select(AnatomicalStructure)
        .where(AnatomicalStructure.parent_id == row.id)
        .order_by(AnatomicalStructure.layer_depth, AnatomicalStructure.name)
    ).all()

    rels_out = db.scalars(
        select(AnatomicalRelationship).where(AnatomicalRelationship.source_id == row.id)
    ).all()
    rels_in = db.scalars(
        select(AnatomicalRelationship).where(AnatomicalRelationship.target_id == row.id)
    ).all()

    related: list[RelatedStructureSchema] = []
    seen_rel: set[str] = set()
    for rel in rels_out:
        target = db.get(AnatomicalStructure, rel.target_id)
        if target and target.id not in seen_rel:
            seen_rel.add(target.id)
            related.append(
                RelatedStructureSchema(
                    id=target.id,
                    name=target.name,
                    latin_name=target.latin_name,
                    system_id=target.system_id,
                    region_id=target.region_id,
                    mesh_key=target.mesh_key,
                    proxy_mesh_key=target.proxy_mesh_key,
                    has_dedicated_mesh=target.has_dedicated_mesh,
                    relationship_type=rel.relationship_type,
                    notes=rel.notes,
                )
            )
    for rel in rels_in:
        source = db.get(AnatomicalStructure, rel.source_id)
        if source and source.id not in seen_rel:
            seen_rel.add(source.id)
            related.append(
                RelatedStructureSchema(
                    id=source.id,
                    name=source.name,
                    latin_name=source.latin_name,
                    system_id=source.system_id,
                    region_id=source.region_id,
                    mesh_key=source.mesh_key,
                    proxy_mesh_key=source.proxy_mesh_key,
                    has_dedicated_mesh=source.has_dedicated_mesh,
                    relationship_type=f"inverse:{rel.relationship_type}",
                    notes=rel.notes,
                )
            )

    base = StructureDetailSchema.model_validate(row)
    base.ancestors = ancestors
    base.children = [StructureSummarySchema.model_validate(c) for c in children]
    base.related = related
    return base


@router.get("/structures/by-mesh/{mesh_key}", response_model=StructureDetailSchema)
def get_structure_by_mesh(mesh_key: str, db: Session = Depends(get_db)):
    row = db.scalar(select(AnatomicalStructure).where(AnatomicalStructure.mesh_key == mesh_key))
    if not row:
        row = db.scalar(select(AnatomicalStructure).where(AnatomicalStructure.id == mesh_key))
    if not row:
        raise HTTPException(status_code=404, detail=f"No anatomical structure mapped to mesh '{mesh_key}'")
    return _build_structure_detail(db, row)


@router.get("/structures/{structure_id}", response_model=StructureDetailSchema)
def get_structure(structure_id: str, db: Session = Depends(get_db)):
    row = db.get(AnatomicalStructure, structure_id)
    if not row:
        raise HTTPException(status_code=404, detail=f"Structure '{structure_id}' not found")
    return _build_structure_detail(db, row)


# --- Bookmarks ---
@router.get("/bookmarks", response_model=list[BookmarkSchema])
def list_bookmarks(db: Session = Depends(get_db)):
    return db.scalars(select(Bookmark).order_by(Bookmark.created_at.desc())).all()


@router.post("/bookmarks", response_model=BookmarkSchema, status_code=201)
def create_bookmark(payload: BookmarkCreate, db: Session = Depends(get_db)):
    if not db.get(AnatomicalStructure, payload.structure_id):
        raise HTTPException(status_code=404, detail="Referenced anatomical structure not found")
    item = Bookmark(
        id=new_id("bmk"),
        user_id="default-researcher",
        structure_id=payload.structure_id,
        label=payload.label,
        notes=payload.notes,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/bookmarks/{bookmark_id}", status_code=204)
def delete_bookmark(bookmark_id: str, db: Session = Depends(get_db)):
    item = db.get(Bookmark, bookmark_id)
    if not item:
        raise HTTPException(status_code=404, detail="Bookmark not found")
    db.delete(item)
    db.commit()


# --- Annotations ---
@router.get("/annotations", response_model=list[AnnotationSchema])
def list_annotations(structure_id: Optional[str] = None, db: Session = Depends(get_db)):
    stmt = select(AnatomicalAnnotation).order_by(AnatomicalAnnotation.created_at.desc())
    if structure_id:
        stmt = stmt.where(AnatomicalAnnotation.structure_id == structure_id)
    return db.scalars(stmt).all()


@router.post("/annotations", response_model=AnnotationSchema, status_code=201)
def create_annotation(payload: AnnotationCreate, db: Session = Depends(get_db)):
    if not db.get(AnatomicalStructure, payload.structure_id):
        raise HTTPException(status_code=404, detail="Referenced anatomical structure not found")
    item = AnatomicalAnnotation(
        id=new_id("ann"),
        user_id="default-researcher",
        structure_id=payload.structure_id,
        title=payload.title,
        body=payload.body,
        world_position=payload.world_position,
        sex_variant=payload.sex_variant,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/annotations/{annotation_id}", status_code=204)
def delete_annotation(annotation_id: str, db: Session = Depends(get_db)):
    item = db.get(AnatomicalAnnotation, annotation_id)
    if not item:
        raise HTTPException(status_code=404, detail="Annotation not found")
    db.delete(item)
    db.commit()


# --- Saved Views ---
@router.get("/saved-views", response_model=list[SavedViewSchema])
def list_saved_views(db: Session = Depends(get_db)):
    return db.scalars(select(SavedView).order_by(SavedView.created_at.desc())).all()


@router.post("/saved-views", response_model=SavedViewSchema, status_code=201)
def create_saved_view(payload: SavedViewCreate, db: Session = Depends(get_db)):
    item = SavedView(
        id=new_id("view"),
        user_id="default-researcher",
        **payload.model_dump(),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/saved-views/{view_id}", status_code=204)
def delete_saved_view(view_id: str, db: Session = Depends(get_db)):
    item = db.get(SavedView, view_id)
    if not item:
        raise HTTPException(status_code=404, detail="Saved view not found")
    db.delete(item)
    db.commit()


# --- Preferences ---
@router.get("/preferences")
def get_preferences(db: Session = Depends(get_db)):
    user = db.get(User, "default-researcher")
    return user.preferences if user else {}


@router.patch("/preferences")
def update_preferences(payload: PreferencesUpdate, db: Session = Depends(get_db)):
    user = db.get(User, "default-researcher")
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    merged = {**(user.preferences or {}), **payload.preferences}
    user.preferences = merged
    db.commit()
    return user.preferences
