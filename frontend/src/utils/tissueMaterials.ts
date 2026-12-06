import * as THREE from 'three';
import type { StructureSummary } from '../types/anatomy';

export type RenderingStyle = 'realistic' | 'schematic';

interface TissueMaterialSpec {
  color: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  sheen: number;
  sheenRoughness: number;
  sheenColor: string;
  isMuscle: boolean;
}

const MUSCLE_COLOR_VARIATIONS: Record<string, string> = {
  // Deep stabilizers slightly darker for layered visual depth
  rotator_cuff_l: '#751e20',
  rotator_cuff_r: '#751e20',
  intercostals_l: '#7c2224',
  intercostals_r: '#7c2224',
  iliopsoas_l: '#792123',
  iliopsoas_r: '#792123',
  pelvic_floor: '#782124',
  diaphragm: '#9e433c',
  // Superficial prime movers rich oxygenated myoglobin crimson
  chest_muscles_l: '#942926',
  chest_muscles_r: '#942926',
  deltoid_l: '#992c28',
  deltoid_r: '#992c28',
  trapezius_l: '#8d2624',
  trapezius_r: '#8d2624',
  back_muscles_l: '#8a2523',
  back_muscles_r: '#8a2523',
  quadriceps_l: '#982c28',
  quadriceps_r: '#982c28',
  gluteal_l: '#922826',
  gluteal_r: '#922826',
  hamstrings_l: '#8b2524',
  hamstrings_r: '#8b2524',
  abdominal_muscles: '#912926',
};

const SPECIFIC_MESH_COLORS: Record<string, string> = {
  // Skeletal
  teeth: '#f3efe3',
  // Cardiovascular
  heart: '#8c1b20',
  aorta: '#b32424',
  coronary_arteries: '#c22929',
  pulmonary_vessels: '#7a3d85',
  vena_cava_superior: '#254e85',
  vena_cava_inferior: '#254e85',
  // Respiratory
  lung_l: '#cf837e',
  lung_r: '#cf837e',
  trachea: '#d8c0b4',
  bronchi: '#d4b3a8',
  larynx: '#d6baa9',
  // Digestive
  liver: '#6b291c',
  gallbladder: '#4c7040',
  stomach: '#c27868',
  pancreas: '#d4af74',
  small_intestine: '#c98776',
  colon: '#b36b59',
  esophagus: '#b87262',
  // Nervous
  brain: '#dcb3ac',
  cerebellum: '#ce9c95',
  brainstem: '#c99690',
  spinal_cord: '#e6c260',
  cranial_nerves: '#e3b84b',
  // Urinary & Lymphatic
  kidney_l: '#742c27',
  kidney_r: '#742c27',
  bladder: '#cca074',
  spleen: '#662433',
  thymus: '#d8b2a2',
  // Skin & Eye
  skin: '#d9a484',
  eye_l: '#f0ede4',
  eye_r: '#f0ede4',
};

export function getTissueMaterialSpec(
  meshKey: string,
  meta: StructureSummary | undefined,
  style: RenderingStyle
): TissueMaterialSpec {
  const sysId = meta?.system_id ?? 'skeletal';
  const k = meshKey.toLowerCase();

  if (style === 'schematic') {
    return {
      color: meta?.color_hex ?? '#cbd5e1',
      roughness: 0.55,
      metalness: 0.04,
      clearcoat: 0,
      clearcoatRoughness: 0.5,
      sheen: 0,
      sheenRoughness: 0.5,
      sheenColor: '#ffffff',
      isMuscle: false,
    };
  }

  const isMuscle =
    sysId === 'muscular' || k === 'diaphragm' || k.startsWith('intercostals');

  if (isMuscle) {
    return {
      color: MUSCLE_COLOR_VARIATIONS[k] ?? '#8f2624',
      roughness: 0.44,
      metalness: 0.02,
      clearcoat: 0.28,
      clearcoatRoughness: 0.34,
      sheen: 0.45,
      sheenRoughness: 0.58,
      sheenColor: '#f29f97',
      isMuscle: true,
    };
  }

  if (sysId === 'skeletal') {
    return {
      color: SPECIFIC_MESH_COLORS[k] ?? '#e5dac0',
      roughness: 0.76,
      metalness: 0.0,
      clearcoat: 0.04,
      clearcoatRoughness: 0.7,
      sheen: 0.14,
      sheenRoughness: 0.75,
      sheenColor: '#f7f1e2',
      isMuscle: false,
    };
  }

  if (sysId === 'cardiovascular') {
    const isVein = k.includes('vein') || k.includes('vena_cava');
    return {
      color: SPECIFIC_MESH_COLORS[k] ?? (isVein ? '#27538a' : '#b32424'),
      roughness: 0.3,
      metalness: 0.03,
      clearcoat: 0.5,
      clearcoatRoughness: 0.22,
      sheen: 0.2,
      sheenRoughness: 0.45,
      sheenColor: isVein ? '#60a5fa' : '#fca5a5',
      isMuscle: false,
    };
  }

  if (sysId === 'integumentary') {
    return {
      color: SPECIFIC_MESH_COLORS[k] ?? '#d9a484',
      roughness: 0.62,
      metalness: 0.0,
      clearcoat: 0.08,
      clearcoatRoughness: 0.55,
      sheen: 0.25,
      sheenRoughness: 0.65,
      sheenColor: '#f5ccb0',
      isMuscle: false,
    };
  }

  if (sysId === 'nervous') {
    return {
      color: SPECIFIC_MESH_COLORS[k] ?? '#dfb89f',
      roughness: 0.42,
      metalness: 0.02,
      clearcoat: 0.34,
      clearcoatRoughness: 0.3,
      sheen: 0.2,
      sheenRoughness: 0.5,
      sheenColor: '#fde68a',
      isMuscle: false,
    };
  }

  // Digestive, Respiratory, Urinary, Endocrine, Lymphatic, Reproductive, Sensory
  return {
    color: SPECIFIC_MESH_COLORS[k] ?? meta?.color_hex ?? '#c88072',
    roughness: 0.36,
    metalness: 0.02,
    clearcoat: 0.46,
    clearcoatRoughness: 0.26,
    sheen: 0.25,
    sheenRoughness: 0.5,
    sheenColor: '#f5b7ad',
    isMuscle: false,
  };
}

function applyMuscleStriationShader(material: THREE.MeshPhysicalMaterial): void {
  material.customProgramCacheKey = () => 'anatomica-muscle-striation-v1';
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vAnatWorldPos;
varying vec3 vAnatWorldNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
vAnatWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vAnatWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vAnatWorldPos;
varying vec3 vAnatWorldNormal;

float anatHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
// World-space anatomical muscle fiber striations & subtle fascial grain
float fiberWaveA = sin(vAnatWorldPos.x * 165.0 + sin(vAnatWorldPos.y * 28.0) * 2.1 + vAnatWorldPos.z * 95.0);
float fiberWaveB = sin(vAnatWorldPos.y * 140.0 + vAnatWorldPos.x * 55.0 + cos(vAnatWorldPos.z * 24.0) * 1.8);
float striation = mix(fiberWaveA, fiberWaveB, abs(vAnatWorldNormal.y) * 0.55 + 0.25);
float organicNoise = anatHash(floor(vAnatWorldPos * 220.0)) * 0.14;
float fiberMask = clamp(striation * 0.5 + 0.5, 0.0, 1.0);
vec3 deepFiber = diffuseColor.rgb * 0.78;
vec3 fasciaStreak = mix(diffuseColor.rgb * 1.14, vec3(0.86, 0.58, 0.55), 0.16);
diffuseColor.rgb = mix(deepFiber, fasciaStreak, fiberMask * 0.85 + organicNoise);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
float roughGrain = sin(vAnatWorldPos.x * 165.0 + vAnatWorldPos.z * 95.0) * 0.06;
roughnessFactor = clamp(roughnessFactor + roughGrain, 0.25, 0.85);`
      );
  };
}

export function createAnatomicalMaterial(
  meshKey: string,
  meta: StructureSummary | undefined,
  style: RenderingStyle
): THREE.MeshPhysicalMaterial {
  const spec = getTissueMaterialSpec(meshKey, meta, style);
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.color),
    roughness: spec.roughness,
    metalness: spec.metalness,
    clearcoat: spec.clearcoat,
    clearcoatRoughness: spec.clearcoatRoughness,
    sheen: spec.sheen,
    sheenRoughness: spec.sheenRoughness,
    sheenColor: new THREE.Color(spec.sheenColor),
    side: THREE.DoubleSide,
    transparent: false,
    opacity: 1,
  });

  if (spec.isMuscle && style === 'realistic') {
    applyMuscleStriationShader(mat);
  }
  return mat;
}
