import { describe, it, expect } from 'vitest';
import { loadSeedState, hydrateState } from '../engine/seedLoader';

describe('T2: Zod Schema Validation & hydrateState() Invariants', () => {
  it('successfully validates seed_state.v1.4.json with Zod', () => {
    const seed = loadSeedState();
    expect(seed.meta.schema_version).toBe('1.4.0-handoff-candidate');
    expect(seed.meta.import_policy.allow_raw_csv_overwrite_runtime_seed).toBe(false);
  });

  it('verifies invariant RAW-009 (80 -> 30 qoh) and RAW-010 (150 -> 100 qoh) on post_gi hydration', () => {
    const initialState = hydrateState('initial');
    const raw009Initial = initialState.initial_snapshot.inventory_snapshots.find(s => s.sku_id === 'RAW-009');
    const raw010Initial = initialState.initial_snapshot.inventory_snapshots.find(s => s.sku_id === 'RAW-010');

    expect(raw009Initial?.qty_on_hand).toBe(80);
    expect(raw010Initial?.qty_on_hand).toBe(150);

    const postGiState = hydrateState('post_gi');
    const raw009Post = postGiState.initial_snapshot.inventory_snapshots.find(s => s.sku_id === 'RAW-009');
    const raw010Post = postGiState.initial_snapshot.inventory_snapshots.find(s => s.sku_id === 'RAW-010');

    expect(raw009Post?.qty_on_hand).toBe(30);
    expect(raw009Post?.qty_reserved).toBe(0);
    expect(raw010Post?.qty_on_hand).toBe(100);
    expect(raw010Post?.qty_reserved).toBe(60);
  });
});
