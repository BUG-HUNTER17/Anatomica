import { useMemo } from 'react';
import * as THREE from 'three';
import { Html, Line } from '@react-three/drei';
import { useAnatomyStore } from '../../store/useAnatomyStore';

const CALLOUT_KEYS = ['skull', 'heart', 'lung_l', 'liver', 'stomach', 'femur_l', 'brain'];

export function ViewportOverlays() {
  const sex = useAnatomyStore((s) => s.sex);
  const structures = useAnatomyStore((s) => s.structures);
  const showLabels = useAnatomyStore((s) => s.showLabels);
  const showJointMarkers = useAnatomyStore((s) => s.showJointMarkers);
  const visibleSystems = useAnatomyStore((s) => s.visibleSystems);
  const isolatedMeshKey = useAnatomyStore((s) => s.isolatedMeshKey);
  const meshSpatialMap = useAnatomyStore((s) => s.meshSpatialMap);
  const selectedStructure = useAnatomyStore((s) => s.selectedStructure);
  const clipping = useAnatomyStore((s) => s.clipping);
  const measurePoints = useAnatomyStore((s) => s.measurePoints);
  const annotations = useAnatomyStore((s) => s.annotations);
  const selectStructureById = useAnatomyStore((s) => s.selectStructureById);

  const jointLandmarks = useMemo(() => {
    if (!showJointMarkers || isolatedMeshKey) return [];
    if (!visibleSystems.skeletal) return [];
    return structures.filter((s) => s.detail_level === 'joint_landmark');
  }, [showJointMarkers, isolatedMeshKey, visibleSystems.skeletal, structures]);

  const calloutStructures = useMemo(() => {
    if (!showLabels) return [];
    return structures.filter(
      (s) => s.mesh_key && CALLOUT_KEYS.includes(s.mesh_key) && visibleSystems[s.system_id]
    );
  }, [showLabels, structures, visibleSystems]);

  const distanceCm = useMemo(() => {
    if (measurePoints.length !== 2) return null;
    const a = new THREE.Vector3(...measurePoints[0]);
    const b = new THREE.Vector3(...measurePoints[1]);
    return (a.distanceTo(b) * 100).toFixed(2);
  }, [measurePoints]);

  const midpoint = useMemo<[number, number, number] | null>(() => {
    if (measurePoints.length !== 2) return null;
    return [
      (measurePoints[0][0] + measurePoints[1][0]) / 2,
      (measurePoints[0][1] + measurePoints[1][1]) / 2,
      (measurePoints[0][2] + measurePoints[1][2]) / 2,
    ];
  }, [measurePoints]);

  // Joint coordinates come from catalog anchors stored in selected structure or computed via lookup
  const jointCoordsMap = useMemo<Record<string, [number, number, number]>>(() => {
    const coords: Record<string, [number, number, number]> = {
      shoulder_l: sex === 'female' ? [0.1563, 1.2876, -0.0346] : [0.1669, 1.3958, -0.0212],
      shoulder_r: sex === 'female' ? [-0.1563, 1.2878, -0.0346] : [-0.1648, 1.394, -0.0181],
      elbow_l: sex === 'female' ? [0.1899, 1.0517, -0.0307] : [0.2106, 1.1238, -0.0315],
      elbow_r: sex === 'female' ? [-0.1899, 1.0519, -0.0307] : [-0.2098, 1.1239, -0.0319],
      wrist_l: sex === 'female' ? [0.2195, 0.8405, -0.0155] : [0.2519, 0.8912, 0.0137],
      wrist_r: sex === 'female' ? [-0.2194, 0.8404, -0.0155] : [-0.2533, 0.8911, 0.014],
      hip_l: sex === 'female' ? [0.096, 0.8304, -0.038] : [0.0966, 0.8944, -0.024],
      hip_r: sex === 'female' ? [-0.096, 0.8305, -0.038] : [-0.0948, 0.8943, -0.0244],
      knee_l: sex === 'female' ? [0.1178, 0.4544, -0.0071] : [0.0765, 0.4495, -0.025],
      knee_r: sex === 'female' ? [-0.1178, 0.4544, -0.007] : [-0.074, 0.4496, -0.025],
      ankle_l: sex === 'female' ? [0.129, 0.0691, -0.0252] : [0.0877, 0.0658, -0.0368],
      ankle_r: sex === 'female' ? [-0.129, 0.0691, -0.0252] : [-0.0867, 0.0658, -0.0374],
    };
    return coords;
  }, [sex]);

  return (
    <group>
      {/* Joint Hotspot Landmarks */}
      {jointLandmarks.map((joint) => {
        const pos = jointCoordsMap[joint.id];
        if (!pos) return null;
        const isSelected = selectedStructure?.id === joint.id;
        return (
          <mesh
            key={joint.id}
            position={pos}
            onClick={(e) => {
              e.stopPropagation();
              void selectStructureById(joint.id, true);
            }}
          >
            <sphereGeometry args={[isSelected ? 0.018 : 0.012, 16, 16]} />
            <meshBasicMaterial
              color={isSelected ? '#38bdf8' : '#f59e0b'}
              transparent
              opacity={isSelected ? 0.95 : 0.72}
            />
          </mesh>
        );
      })}

      {/* Anatomical Callout Labels */}
      {calloutStructures.map((s) => {
        const spatial = s.mesh_key ? meshSpatialMap[s.mesh_key] : undefined;
        if (!spatial) return null;
        return (
          <Html
            key={s.id}
            position={[spatial.center[0], spatial.center[1] + spatial.size[1] * 0.15, spatial.center[2]]}
            center
            distanceFactor={2.6}
          >
            <button
              onClick={() => void selectStructureById(s.id, true)}
              className="px-2 py-0.5 rounded bg-[#10141a]/90 border border-[#2c3748] text-[11px] font-medium text-slate-100 whitespace-nowrap hover:border-sky-400 hover:text-sky-300 shadow-md transition-colors"
            >
              {s.name}
            </button>
          </Html>
        );
      })}

      {/* Sectional Clipping Plane Visual Guide */}
      {clipping.enabled && (
        <mesh
          position={
            clipping.axis === 'sagittal'
              ? [clipping.offset, 0.9, 0]
              : clipping.axis === 'coronal'
              ? [0, 0.9, clipping.offset]
              : [0, clipping.offset, 0]
          }
          rotation={
            clipping.axis === 'sagittal'
              ? [0, Math.PI / 2, 0]
              : clipping.axis === 'coronal'
              ? [0, 0, 0]
              : [Math.PI / 2, 0, 0]
          }
        >
          <planeGeometry args={[1.1, 2.0]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.07}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Measurement Tool Markers & Distance Readout */}
      {measurePoints.map((pt, idx) => (
        <mesh key={`m-${idx}`} position={pt}>
          <sphereGeometry args={[0.01, 14, 14]} />
          <meshBasicMaterial color="#2dd4bf" />
        </mesh>
      ))}
      {measurePoints.length === 2 && midpoint && distanceCm && (
        <>
          <Line points={measurePoints} color="#2dd4bf" lineWidth={2} />
          <Html position={midpoint} center>
            <div className="px-2 py-0.5 rounded bg-[#0c1418]/95 border border-teal-400/70 text-[11px] font-mono text-teal-300 whitespace-nowrap shadow-lg">
              {distanceCm} cm ({(parseFloat(distanceCm) * 10).toFixed(1)} mm)
            </div>
          </Html>
        </>
      )}

      {/* User Pinned 3D Annotations */}
      {annotations
        .filter((a) => a.sex_variant === sex)
        .map((ann) => (
          <Html key={ann.id} position={ann.world_position} center distanceFactor={2.4}>
            <div
              onClick={() => void selectStructureById(ann.structure_id, true)}
              className="cursor-pointer group relative"
            >
              <div className="w-3 h-3 rounded-full bg-amber-400 border-2 border-[#090b0e] shadow ring-2 ring-amber-400/40" />
              <div className="hidden group-hover:block absolute left-4 top-0 w-44 p-2 rounded bg-[#10141a]/95 border border-amber-400/50 text-[11px] text-slate-100 shadow-xl z-20">
                <div className="font-semibold text-amber-300">{ann.title}</div>
                <div className="text-slate-300 mt-0.5">{ann.body}</div>
              </div>
            </div>
          </Html>
        ))}
    </group>
  );
}
