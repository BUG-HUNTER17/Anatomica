import { beforeEach, describe, expect, it } from 'vitest';
import { useAnatomyStore } from './useAnatomyStore';

describe('useAnatomyStore', () => {
  beforeEach(() => {
    useAnatomyStore.getState().resetView();
  });

  it('switches visualization modes and updates system visibility', () => {
    const store = useAnatomyStore.getState();
    store.setVisualizationMode('skeletal');
    const state = useAnatomyStore.getState();
    expect(state.visualizationMode).toBe('skeletal');
    expect(state.visibleSystems.skeletal).toBe(true);
    expect(state.visibleSystems.muscular).toBe(false);

    store.setVisualizationMode('exploded');
    expect(useAnatomyStore.getState().explodeFactor).toBeGreaterThan(0);

    store.setVisualizationMode('sectional');
    expect(useAnatomyStore.getState().clipping.enabled).toBe(true);
  });

  it('handles mesh hiding, isolation, and restoration', () => {
    const store = useAnatomyStore.getState();
    store.hideMesh('deltoid_l');
    expect(useAnatomyStore.getState().hiddenMeshes).toContain('deltoid_l');

    store.isolateMesh('heart');
    expect(useAnatomyStore.getState().isolatedMeshKey).toBe('heart');

    store.showAllMeshes();
    expect(useAnatomyStore.getState().hiddenMeshes).toEqual([]);
    expect(useAnatomyStore.getState().isolatedMeshKey).toBeNull();
  });

  it('resets view cleanly', () => {
    const store = useAnatomyStore.getState();
    store.setLayerDepthMin(3);
    store.setExplodeFactor(0.8);
    store.setClipping({ enabled: true, axis: 'coronal', offset: 0.12 });
    store.resetView();

    const reset = useAnatomyStore.getState();
    expect(reset.layerDepthMin).toBe(0);
    expect(reset.explodeFactor).toBe(0);
    expect(reset.clipping.enabled).toBe(false);
    expect(reset.visualizationMode).toBe('full_body');
  });
});
