import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useAnatomyStore } from '../../store/useAnatomyStore';

interface CameraRigProps {
  onCameraSnapshot?: (pos: [number, number, number], target: [number, number, number]) => void;
}

export function CameraRig({ onCameraSnapshot }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const cameraCommand = useAnatomyStore((s) => s.cameraCommand);

  const animatingRef = useRef(false);
  const goalPosRef = useRef(new THREE.Vector3(0, 1.05, 2.35));
  const goalTargetRef = useRef(new THREE.Vector3(0, 0.9, 0));

  useEffect(() => {
    if (!cameraCommand) return;
    goalPosRef.current.set(...cameraCommand.position);
    goalTargetRef.current.set(...cameraCommand.target);
    animatingRef.current = true;
  }, [cameraCommand]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (animatingRef.current) {
      const alpha = Math.min(1, delta * 5.2);
      camera.position.lerp(goalPosRef.current, alpha);
      controls.target.lerp(goalTargetRef.current, alpha);
      controls.update();

      if (
        camera.position.distanceTo(goalPosRef.current) < 0.008 &&
        controls.target.distanceTo(goalTargetRef.current) < 0.008
      ) {
        camera.position.copy(goalPosRef.current);
        controls.target.copy(goalTargetRef.current);
        controls.update();
        animatingRef.current = false;
      }
    }

    if (onCameraSnapshot) {
      onCameraSnapshot(
        [camera.position.x, camera.position.y, camera.position.z],
        [controls.target.x, controls.target.y, controls.target.z]
      );
    }
  });

  const stopAnimation = () => {
    animatingRef.current = false;
  };

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0, 0.9, 0]}
      enableDamping
      dampingFactor={0.08}
      minDistance={0.18}
      maxDistance={5.5}
      maxPolarAngle={Math.PI * 0.98}
      onStart={stopAnimation}
    />
  );
}
