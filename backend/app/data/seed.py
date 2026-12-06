import uuid
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.data.seed_data import ASSETS, BODY_REGIONS, RELATIONSHIPS, SYSTEMS, build_structures
from app.models.anatomy import (
    AnatomicalAsset,
    AnatomicalRelationship,
    AnatomicalStructure,
    AnatomicalSystem,
    BodyRegion,
    User,
)


def seed_database(db: Session) -> None:
    """Idempotently seed systems, regions, assets, structures, relationships, and default researcher user."""
    existing_sys = db.scalar(select(AnatomicalSystem.id).limit(1))
    if existing_sys is None:
        for sys_data in SYSTEMS:
            db.add(AnatomicalSystem(**sys_data))
        db.flush()

    existing_reg = db.scalar(select(BodyRegion.id).limit(1))
    if existing_reg is None:
        for reg_data in BODY_REGIONS:
            db.add(BodyRegion(**reg_data))
        db.flush()

    existing_asset = db.scalar(select(AnatomicalAsset.id).limit(1))
    if existing_asset is None:
        for asset_data in ASSETS:
            db.add(AnatomicalAsset(**asset_data))
        db.flush()

    existing_struct = db.scalar(select(AnatomicalStructure.id).limit(1))
    if existing_struct is None:
        structures = build_structures()
        valid_ids = {s["id"] for s in structures}
        for s_data in structures:
            if s_data["parent_id"] and s_data["parent_id"] not in valid_ids:
                s_data["parent_id"] = "human_body"
            db.add(AnatomicalStructure(**s_data))
        db.flush()

        for rel_data in RELATIONSHIPS:
            if rel_data["source_id"] in valid_ids and rel_data["target_id"] in valid_ids:
                db.add(AnatomicalRelationship(**rel_data))
        db.flush()

    default_user = db.get(User, "default-researcher")
    if default_user is None:
        db.add(
            User(
                id="default-researcher",
                username="researcher",
                display_name="Anatomy Lab Researcher",
                role="researcher",
                preferences={
                    "default_sex": "male",
                    "show_labels": True,
                    "highlight_on_hover": True,
                    "smooth_camera": True,
                },
            )
        )
    db.commit()


def new_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:12]}"
