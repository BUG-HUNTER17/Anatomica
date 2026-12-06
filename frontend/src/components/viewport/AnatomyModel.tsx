import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { useAnatomyStore } from '../../store/useAnatomyStore';
import { createAnatomicalMaterial } from '../../utils/tissueMaterials';
import type { MeshSpatialInfo, SexVariant, StructureSummary } from '../../types/anatomy';

interface CachedSceneData {
  scene: THREE.Group;
  spatialMap: Record<string, MeshSpatialInfo>;
  originalCenters: Record<string, THREE.Vector3>;
  originalMaterials: Record<
    string,
    {
      color: THREE.Color;
      roughness: number;
      metalness: number;
    }
  >;
}

const gltfCache = new Map<SexVariant, CachedSceneData>();

function countTriangles(geometry: THREE.BufferGeometry): number {
  if (geometry.index) {
    return Math.round(geometry.index.count / 3);
  }
  const pos = geometry.attributes.position;
  return pos ? Math.round(pos.count / 3) : 0;
}

export function AnatomyModel() {
  const { gl } = useThree();
  const sex = useAnatomyStore((s) => s.sex);
  const structures = useAnatomyStore((s) => s.structures);
  const renderingStyle = useAnatomyStore((s) => s.renderingStyle);
  const visibleSystems = useAnatomyStore((s) => s.visibleSystems);
  const systemOpacities = useAnatomyStore((s) => s.systemOpacities);
  const meshOpacities = useAnatomyStore((s) => s.meshOpacities);
  const hiddenMeshes = useAnatomyStore((s) => s.hiddenMeshes);
  const isolatedMeshKey = useAnatomyStore((s) => s.isolatedMeshKey);
  const hoveredMeshKey = useAnatomyStore((s) => s.hoveredMeshKey);
  const selectedStructure = useAnatomyStore((s) => s.selectedStructure);
  const layerDepthMin = useAnatomyStore((s) => s.layerDepthMin);
  const explodeFactor = useAnatomyStore((s) => s.explodeFactor);
  const clipping = useAnatomyStore((s) => s.clipping);
  const measurementMode = useAnatomyStore((s) => s.measurementMode);
  const annotationMode = useAnatomyStore((s) => s.annotationMode);

  const setLoadingModel = useAnatomyStore((s) => s.setLoadingModel);
  const registerMeshSpatialMap = useAnatomyStore((s) => s.registerMeshSpatialMap);
  const setHoveredMesh = useAnatomyStore((s) => s.setHoveredMesh);
  const selectStructureByMesh = useAnatomyStore((s) => s.selectStructureByMesh);
  const addMeasurePoint = useAnatomyStore((s) => s.addMeasurePoint);
  const setPendingAnnotationPoint = useAnatomyStore((s) => s.setPendingAnnotationPoint);

  const groupRef = useRef<THREE.Group>(null);
  const loadedDataRef = useRef<CachedSceneData | null>(null);
  const structureByMeshRef = useRef<Map<string, StructureSummary>>(new Map());
  const clipPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(1, 0, 0), 0));

  // Fast lookup map from mesh_key -> StructureSummary
  const structureByMesh = useMemo(() => {
    const map = new Map<string, StructureSummary>();
    for (const s of structures) {
      if (s.mesh_key) {
        map.set(s.mesh_key, s);
      }
    }
    structureByMeshRef.current = map;
    return map;
  }, [structures]);

  useEffect(() => {
    gl.localClippingEnabled = true;
  }, [gl]);

  // Update clipping plane
  useEffect(() => {
    const sign = clipping.flipped ? -1 : 1;
    if (clipping.axis === 'sagittal') {
      clipPlaneRef.current.set(new THREE.Vector3(1 * sign, 0, 0), -clipping.offset * sign);
    } else if (clipping.axis === 'coronal') {
      clipPlaneRef.current.set(new THREE.Vector3(0, 0, 1 * sign), -clipping.offset * sign);
    } else {
      clipPlaneRef.current.set(new THREE.Vector3(0, 1 * sign, 0), -clipping.offset * sign);
    }
  }, [clipping]);

  // Load GLB model with MeshoptDecoder + Draco fallback
  useEffect(() => {
    let cancelled = false;

    const mountCached = (data: CachedSceneData) => {
      if (cancelled || !groupRef.current) return;
      while (groupRef.current.children.length > 0) {
        groupRef.current.remove(groupRef.current.children[0]);
      }
      groupRef.current.add(data.scene);
      loadedDataRef.current = data;
      registerMeshSpatialMap(data.spatialMap);
      setLoadingModel(false, 100, null);
    };

    if (gltfCache.has(sex)) {
      mountCached(gltfCache.get(sex)!);
      return;
    }

    setLoadingModel(true, 5, null);

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    loader.setDRACOLoader(dracoLoader);

    const modelPath = sex === 'female' ? '/models/anatomy-female.glb' : '/models/anatomy-male.glb';

    loader.load(
      modelPath,
      (gltf) => {
        if (cancelled) return;
        const root = gltf.scene;
        const spatialMap: Record<string, MeshSpatialInfo> = {};
        const originalCenters: Record<string, THREE.Vector3> = {};
        const originalMaterials: Record<
          string,
          { color: THREE.Color; roughness: number; metalness: number }
        > = {};

        root.updateMatrixWorld(true);

        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            const key = obj.name;
            obj.castShadow = true;
            obj.receiveShadow = true;

            // Create tissue-accurate physical material for each anatomical mesh
            const meta = structureByMeshRef.current.get(key);
            const physMat = createAnatomicalMaterial(key, meta, useAnatomyStore.getState().renderingStyle);
            obj.material = physMat;
            originalMaterials[key] = {
              color: physMat.color.clone(),
              roughness: physMat.roughness,
              metalness: physMat.metalness,
            };

            const box = new THREE.Box3().setFromObject(obj);
            const center = new THREE.Vector3();
            const size = new THREE.Vector3();
            box.getCenter(center);
            box.getSize(size);

            originalCenters[key] = obj.position.clone();
            spatialMap[key] = {
              meshKey: key,
              center: [center.x, center.y, center.z],
              size: [size.x, size.y, size.z],
              triangles: countTriangles(obj.geometry),
            };
          }
        });

        const cached: CachedSceneData = {
          scene: root,
          spatialMap,
          originalCenters,
          originalMaterials,
        };
        gltfCache.set(sex, cached);
        dracoLoader.dispose();
        mountCached(cached);
      },
      (progress) => {
        if (cancelled) return;
        if (progress.total > 0) {
          const pct = Math.min(98, Math.round((progress.loaded / progress.total) * 100));
          setLoadingModel(true, pct, null);
        }
      },
      (err) => {
        if (cancelled) return;
        console.error('GLB load failed:', err);
        setLoadingModel(false, 0, `Failed to load 3D anatomy asset (${modelPath}).`);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [sex, registerMeshSpatialMap, setLoadingModel]);

  // Rebuild tissue materials whenever structure catalog loads or renderingStyle switches
  useEffect(() => {
    const data = loadedDataRef.current;
    if (!data || structureByMesh.size === 0) return;

    data.scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const key = obj.name;
      const meta = structureByMesh.get(key);
      const oldMat = obj.material;
      const physMat = createAnatomicalMaterial(key, meta, renderingStyle);
      obj.material = physMat;
      data.originalMaterials[key] = {
        color: physMat.color.clone(),
        roughness: physMat.roughness,
        metalness: physMat.metalness,
      };
      if (oldMat instanceof THREE.Material) {
        oldMat.dispose();
      }
    });
  }, [structureByMesh, renderingStyle, sex]);

  const activeSelectedMeshKey =
    selectedStructure?.mesh_key ?? selectedStructure?.proxy_mesh_key ?? null;

  // Apply visibility, opacity, highlight, and clipping planes cleanly whenever state changes
  useEffect(() => {
    const data = loadedDataRef.current;
    if (!data) return;

    const activeClipPlanes = clipping.enabled ? [clipPlaneRef.current] : [];

    data.scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const key = obj.name;
      const meta = structureByMesh.get(key);
      const sysId = meta?.system_id ?? 'skeletal';
      const depth = meta?.layer_depth ?? 2;

      const isHidden = hiddenMeshes.includes(key);
      const systemEnabled = visibleSystems[sysId] ?? true;
      const passesLayer = depth >= layerDepthMin;
      const passesIsolation = !isolatedMeshKey || isolatedMeshKey === key;

      const isVisible = !isHidden && systemEnabled && passesLayer && passesIsolation;
      obj.visible = isVisible;

      const mat = obj.material as THREE.MeshPhysicalMaterial;
      const orig = data.originalMaterials[key];
      if (!orig) return;

      const sysOpacity = systemOpacities[sysId] ?? 1.0;
      const customOpacity = meshOpacities[key];
      const finalOpacity = customOpacity !== undefined ? customOpacity : sysOpacity;

      const isSelected = activeSelectedMeshKey === key;
      const isHovered = hoveredMeshKey === key;

      mat.opacity = finalOpacity;
      mat.transparent = finalOpacity < 0.99;
      mat.depthWrite = finalOpacity >= 0.85;
      mat.clippingPlanes = activeClipPlanes;
      mat.clipShadows = clipping.enabled;

      // Translucent skin lets pointer rays pass straight through to internal structures unless selected/isolated
      if (key === 'skin' && finalOpacity < 0.45 && !isolatedMeshKey && !isSelected) {
        obj.userData.passthrough = true;
      } else {
        obj.userData.passthrough = false;
      }

      if (isSelected) {
        mat.emissive.set('#0ea5e9');
        mat.emissiveIntensity = 0.55;
      } else if (isHovered) {
        mat.emissive.set('#38bdf8');
        mat.emissiveIntensity = 0.35;
      } else {
        mat.emissive.set('#000000');
        mat.emissiveIntensity = 0;
      }
      mat.needsUpdate = true;
    });
  }, [
    structureByMesh,
    renderingStyle,
    visibleSystems,
    systemOpacities,
    meshOpacities,
    hiddenMeshes,
    isolatedMeshKey,
    hoveredMeshKey,
    activeSelectedMeshKey,
    layerDepthMin,
    clipping,
  ]);

  // Smooth exploded view interpolation on every animation frame without React re-renders
  useFrame((_, delta) => {
    const data = loadedDataRef.current;
    if (!data) return;

    const lerpAlpha = Math.min(1, delta * 7.5);
    data.scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      const key = obj.name;
      const origPos = data.originalCenters[key];
      const spatial = data.spatialMap[key];
      if (!origPos || !spatial) return;

      if (explodeFactor <= 0.001) {
        obj.position.lerp(origPos, lerpAlpha);
        return;
      }

      const meta = structureByMesh.get(key);
      const cx = spatial.center[0];
      const cz = spatial.center[2];
      const lateralLen = Math.hypot(cx, cz);

      // Push outward radially from midline spine axis; deeper organs push slightly less than superficial muscles/ribs
      const depthScale = meta?.system_id === 'integumentary' ? 1.55 : meta?.system_id === 'muscular' ? 1.25 : 0.9;
      const radialDirX = lateralLen > 0.015 ? cx / lateralLen : 0;
      const radialDirZ = lateralLen > 0.015 ? cz / lateralLen : key === 'sternum' ? 1 : key.includes('spine') ? -1 : 0.4;

      const offsetMag = explodeFactor * 0.42 * depthScale;
      const targetPos = new THREE.Vector3(
        origPos.x + radialDirX * offsetMag,
        origPos.y + (meta?.system_id === 'skeletal' && key === 'skull' ? explodeFactor * 0.12 : 0),
        origPos.z + radialDirZ * offsetMag
      );

      obj.position.lerp(targetPos, lerpAlpha);
    });
  });

  const pickFirstValidMesh = (e: ThreeEvent<PointerEvent | MouseEvent>): THREE.Intersection | null => {
    for (const hit of e.intersections) {
      if (hit.object instanceof THREE.Mesh && hit.object.visible && !hit.object.userData.passthrough) {
        return hit;
      }
    }
    return null;
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    const hit = pickFirstValidMesh(e);
    if (!hit) {
      if (hoveredMeshKey !== null) setHoveredMesh(null);
      document.body.style.cursor = 'auto';
      return;
    }
    const key = hit.object.name;
    if (key !== hoveredMeshKey) {
      setHoveredMesh(key);
    }
    document.body.style.cursor = measurementMode || annotationMode ? 'crosshair' : 'pointer';
  };

  const handlePointerOut = () => {
    setHoveredMesh(null);
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    // Ignore drag-orbit releases
    if (e.delta > 5) return;
    e.stopPropagation();
    const hit = pickFirstValidMesh(e);
    if (!hit) return;

    const pt: [number, number, number] = [hit.point.x, hit.point.y, hit.point.z];
    if (measurementMode) {
      addMeasurePoint(pt);
      return;
    }
    if (annotationMode) {
      setPendingAnnotationPoint(pt);
      return;
    }
    void selectStructureByMesh(hit.object.name, true);
  };

  return (
    <group
      ref={groupRef}
      onPointerMove={handlePointerMove}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    />
  );
}
