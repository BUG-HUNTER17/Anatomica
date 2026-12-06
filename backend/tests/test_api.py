import pytest

from app.api.routes import (
    create_annotation,
    create_bookmark,
    create_saved_view,
    delete_annotation,
    delete_bookmark,
    delete_saved_view,
    get_structure,
    get_structure_by_mesh,
    get_structure_tree,
    health_check,
    list_annotations,
    list_bookmarks,
    list_regions,
    list_saved_views,
    list_structures,
    list_systems,
    search_structures,
)
from app.db.session import SessionLocal
from app.main import init_db
from app.schemas.anatomy import AnnotationCreate, BookmarkCreate, SavedViewCreate


@pytest.fixture(scope="module")
def db():
    init_db()
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


def test_health_and_counts(db):
    data = health_check(db)
    assert data["status"] == "ok"
    assert data["structures_indexed"] == 190


def test_systems_and_regions_complete(db):
    systems = list_systems(db)
    regions = list_regions(db)
    assert len(systems) == 12
    assert len(regions) == 18


def test_search_and_hierarchy(db):
    items = search_structures(q="Biceps Brachii", system_id=None, sex=None, limit=25, db=db)
    assert any(item.id == "muscle_biceps_brachii_l" for item in items)

    detail = get_structure("muscle_biceps_brachii_l", db=db)
    assert detail.system_id == "muscular"
    assert detail.has_dedicated_mesh is False
    assert detail.proxy_mesh_key == "upper_arm_muscles_l"
    assert len(detail.origin) >= 2
    assert len(detail.insertion) >= 2
    assert "Musculocutaneous nerve" in detail.innervation[0]
    assert len(detail.ancestors) >= 2

    art = get_structure("radial_head_articular_surface_l", db=db)
    ancestor_ids = [a.id for a in art.ancestors]
    assert "human_body" in ancestor_ids
    assert "forearm_l" in ancestor_ids
    assert "bone_radius_l" in ancestor_ids
    assert "bone_radial_head_l" in ancestor_ids

    tree = get_structure_tree(sex="male", db=db)
    assert len(tree) >= 1
    assert tree[0].id == "human_body"


def test_mesh_lookup_and_sex_filtering(db):
    heart = get_structure_by_mesh("heart", db=db)
    assert heart.has_dedicated_mesh is True
    assert heart.mesh_key == "heart"
    assert any(c.id == "heart_left_ventricle" for c in heart.children)

    male_structs = list_structures(sex="male", db=db)
    female_structs = list_structures(sex="female", db=db)
    assert any(s.id == "prostate" for s in male_structs)
    assert not any(s.id == "uterus" for s in male_structs)
    assert any(s.id == "uterus" for s in female_structs)
    assert not any(s.id == "prostate" for s in female_structs)


def test_bookmarks_annotations_and_views_lifecycle(db):
    bmk = create_bookmark(
        BookmarkCreate(structure_id="heart", label="Cardiac Apex Review", notes="Inspect LV wall"),
        db=db,
    )
    assert any(b.id == bmk.id for b in list_bookmarks(db=db))
    delete_bookmark(bmk.id, db=db)
    assert not any(b.id == bmk.id for b in list_bookmarks(db=db))

    ann = create_annotation(
        AnnotationCreate(
            structure_id="deltoid_l",
            title="IM Injection Landmark",
            body="2-3 fingerbreadths below acromion",
            world_position=[0.17, 1.38, -0.02],
            sex_variant="male",
        ),
        db=db,
    )
    assert any(a.id == ann.id for a in list_annotations(structure_id="deltoid_l", db=db))
    delete_annotation(ann.id, db=db)

    view = create_saved_view(
        SavedViewCreate(
            name="Thorax Dissection",
            sex_variant="male",
            visualization_mode="layer",
            camera_position=[0.0, 1.3, 0.8],
            camera_target=[0.0, 1.26, 0.0],
            visible_systems=["skeletal", "cardiovascular", "respiratory"],
            hidden_meshes=["skin"],
        ),
        db=db,
    )
    assert any(v.id == view.id for v in list_saved_views(db=db))
    delete_saved_view(view.id, db=db)
