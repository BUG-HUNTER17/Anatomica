import { describe, expect, it } from 'vitest';
import { getTissueMaterialSpec } from './tissueMaterials';
import type { StructureSummary } from '../types/anatomy';

const mockStruct = (overrides: Partial<StructureSummary>): StructureSummary => ({
  id: 'test',
  name: 'Test',
  abbreviations: [],
  classification: 'Test',
  system_id: 'muscular',
  region_id: 'shoulder',
  has_dedicated_mesh: true,
  detail_level: 'macroscopic',
  sex_filter: 'both',
  layer_depth: 1,
  color_hex: '#b5463d',
  location: 'Shoulder',
  ...overrides,
});

describe('tissueMaterials', () => {
  it('assigns oxygenated muscle colors, sheen, clearcoat, and striation flag in realistic mode', () => {
    const deltoid = getTissueMaterialSpec('deltoid_l', mockStruct({ system_id: 'muscular' }), 'realistic');
    const rotator = getTissueMaterialSpec('rotator_cuff_l', mockStruct({ system_id: 'muscular' }), 'realistic');

    expect(deltoid.isMuscle).toBe(true);
    expect(deltoid.color).toBe('#992c28');
    expect(rotator.color).toBe('#751e20');
    expect(deltoid.clearcoat).toBeGreaterThan(0.2);
    expect(deltoid.sheen).toBeGreaterThan(0.3);
  });

  it('assigns matte ivory to skeletal bones and distinct red/blue to arteries vs veins', () => {
    const femur = getTissueMaterialSpec('femur_l', mockStruct({ system_id: 'skeletal', color_hex: '#efe6d2' }), 'realistic');
    const aorta = getTissueMaterialSpec('aorta', mockStruct({ system_id: 'cardiovascular' }), 'realistic');
    const vena = getTissueMaterialSpec('vena_cava_superior', mockStruct({ system_id: 'cardiovascular' }), 'realistic');

    expect(femur.isMuscle).toBe(false);
    expect(femur.roughness).toBeGreaterThan(0.7);
    expect(aorta.color).toBe('#b32424');
    expect(vena.color).toBe('#254e85');
  });

  it('uses catalog color without striations in schematic mode', () => {
    const deltoid = getTissueMaterialSpec('deltoid_l', mockStruct({ system_id: 'muscular', color_hex: '#b5463d' }), 'schematic');
    expect(deltoid.isMuscle).toBe(false);
    expect(deltoid.color).toBe('#b5463d');
    expect(deltoid.clearcoat).toBe(0);
  });
});
