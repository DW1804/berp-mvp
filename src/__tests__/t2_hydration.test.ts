import { describe, it, expect } from 'vitest';
import { loadSeedState, hydrateState, mergeSnapshot } from '../engine/seedLoader';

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

it('retains lot cost and expiry, serial dates/cost, and unrelated SKU rows', () => {
  const seed = loadSeedState();
  const original = seed.initial_snapshot;
  original.inventory_snapshots.push({ sku_id: 'SECONDARY', stock_source: 'WH-RM', qty_on_hand: 7, qty_reserved: 0, qty_available: 7 });
  original.inventory_snapshots.push({ ...original.inventory_snapshots[0], stock_source: 'WH-SECONDARY', qty_on_hand: 9 });
  const merged = mergeSnapshot(original, seed.post_gi_state);
  expect(merged.lots[0]).toMatchObject({ qty_on_hand: 0, status: 'DEPLETED', expiry_date: '2027-06-30', unit_cost: 65000 });
  expect(merged.serial_units[0]).toMatchObject({ qty_on_hand: 40, received_date: '2026-11-01', unit_cost: 122000 });
  expect(merged.inventory_snapshots).toContainEqual(original.inventory_snapshots[2]);
  expect(merged.inventory_snapshots).toContainEqual(original.inventory_snapshots[3]);
  expect(original.lots[0].qty_on_hand).toBe(30);
});
