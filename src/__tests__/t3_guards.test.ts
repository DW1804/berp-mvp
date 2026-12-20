import { describe, it, expect } from 'vitest';
import { loadSeedState } from '../engine/seedLoader';
import { evaluateGuard } from '../engine/guardEngine';

describe('T3: Guard Engine (EC-01 .. EC-05)', () => {
  const seed = loadSeedState();

  it('EC-01: ERR_GRN_TOLERANCE blocks when tolerance exceeded', () => {
    const res = evaluateGuard('EC-01', seed, {
      po: { qty_ordered: 100, qty_received: 90, tolerance_pct: 5 },
    });
    expect(res.passed).toBe(false);
    expect(res.error_code).toBe('ERR_GRN_TOLERANCE');
    expect(res.http_status).toBe(422);
    expect(res.severity).toBe('BLOCKED');
  });

  it('EC-01: Passes when within tolerance', () => {
    const res = evaluateGuard('EC-01', seed, {
      po: { qty_ordered: 100, qty_received: 96, tolerance_pct: 5 },
    });
    expect(res.passed).toBe(true);
  });

  it('EC-02: ERR_SCRAP_APPROVAL_REQ blocks when scrap exceeds rate without approval', () => {
    const res = evaluateGuard('EC-02', seed, {
      wo: seed.work_order,
      component_sku_id: 'RAW-006',
      scrap_qty: 2, // 2 / 50 = 4% > 1.0% rate
      scrap_reason: null,
      manager_approved: false,
    });
    expect(res.passed).toBe(false);
    expect(res.error_code).toBe('ERR_SCRAP_APPROVAL_REQ');
    expect(res.http_status).toBe(403);
    expect(res.severity).toBe('BLOCKED');
  });

  it('EC-02: Passes when manager approved and reason provided', () => {
    const res = evaluateGuard('EC-02', seed, {
      wo: seed.work_order,
      component_sku_id: 'RAW-006',
      scrap_qty: 2,
      scrap_reason: 'Machine calibration error',
      manager_approved: true,
    });
    expect(res.passed).toBe(true);
  });

  it('EC-03: ERR_PERIOD_LOCKED blocks when period is LOCKED', () => {
    const res = evaluateGuard('EC-03', seed, {
      period: { status: 'LOCKED' },
    });
    expect(res.passed).toBe(false);
    expect(res.error_code).toBe('ERR_PERIOD_LOCKED');
    expect(res.http_status).toBe(409);
    expect(res.severity).toBe('BLOCKED');
  });

  it('EC-04: ERR_NEGATIVE_STOCK blocks when available stock is insufficient', () => {
    const res = evaluateGuard('EC-04', seed, {
      snapshot: { qty_available: 30 },
      request: { sku_id: 'RAW-009', stock_source: 'EXISTING_STOCK_WH-RM', qty_to_issue: 50 },
      reservations: seed.reservations,
    });
    expect(res.passed).toBe(false);
    expect(res.error_code).toBe('ERR_NEGATIVE_STOCK');
    expect(res.http_status).toBe(422);
    expect(res.severity).toBe('BLOCKED');
  });

  it('EC-05: ERR_LOT_EXPIRED blocks when issuing expired lot on simulation date', () => {
    const res = evaluateGuard('EC-05', seed, {
      meta: { simulation_date: '2026-12-20' },
      lots: [
        { lot_id: 'LOT-RAW009-2025Z', tracking_type: 'LOT', expiry_date: '2026-10-31', status: 'EXPIRED' }
      ],
      request: { active_lot_id: 'LOT-RAW009-2025Z', doc_type: 'GI', sku_id: 'RAW-009', stock_source: 'EXISTING_STOCK_WH-RM', qty_to_issue: 10 }
    });
    expect(res.passed).toBe(false);
    expect(res.error_code).toBe('ERR_LOT_EXPIRED');
    expect(res.http_status).toBe(422);
    expect(res.severity).toBe('BLOCKED');
  });
});

it('EC-02 blocks missing or unknown components and an empty approval reason', () => {
  const seed = loadSeedState();
  const context = { wo: seed.work_order, scrap_qty: 2, manager_approved: true, scrap_reason: ' ' };
  for (const component_sku_id of [undefined, 'UNKNOWN', 'RAW-006']) {
    expect(evaluateGuard('EC-02', seed, { ...context, component_sku_id })).toMatchObject({
      passed: false, error_code: 'ERR_SCRAP_APPROVAL_REQ', severity: 'BLOCKED',
    });
  }
});

it('EC-04 counts active reservations once and grants only the matching hold', () => {
  const seed = loadSeedState();
  const stock = seed.initial_snapshot.inventory_snapshots.find(row => row.sku_id === 'RAW-010')!;
  const pass = (qty_to_issue: number, reservation_id?: string, snapshot = stock) => evaluateGuard('EC-04', seed, {
    snapshot, reservations: seed.reservations, request: { sku_id: stock.sku_id, stock_source: stock.stock_source, qty_to_issue, reservation_id },
  }).passed;
  expect(pass(90)).toBe(true);
  expect(pass(91)).toBe(false);
  expect(pass(150, 'RSV-WO003-06')).toBe(true);
  expect(pass(151, 'RSV-WO003-06')).toBe(false);
  expect(pass(91, 'RSV-WO003-01')).toBe(false);
  const postGi = seed.post_gi_state.inventory_snapshots.find(row => row.sku_id === 'RAW-010')!;
  expect(pass(40, undefined, { ...stock, ...postGi })).toBe(true);
  expect(pass(41, undefined, { ...stock, ...postGi })).toBe(false);
});

it('EC-03 passes an open period; EC-04 passes exact available stock; EC-05 passes an unexpired lot', () => {
  const seed = loadSeedState();
  expect(evaluateGuard('EC-03', seed, { period: { status: 'OPEN' }, wo: seed.work_order }).passed).toBe(true);
  const stock = seed.initial_snapshot.inventory_snapshots[0];
  expect(evaluateGuard('EC-04', seed, {
    snapshot: stock, reservations: seed.reservations,
    request: { sku_id: stock.sku_id, stock_source: stock.stock_source, qty_to_issue: stock.qty_available },
  }).passed).toBe(true);
  expect(evaluateGuard('EC-05', seed, {
    meta: seed.meta, lots: [{ lot_id: 'ok', tracking_type: 'LOT', expiry_date: '2027-05-01', status: 'VALID' }],
    request: { active_lot_id: 'ok', doc_type: 'GI', sku_id: stock.sku_id, stock_source: stock.stock_source, qty_to_issue: 1 },
  }).passed).toBe(true);
});
