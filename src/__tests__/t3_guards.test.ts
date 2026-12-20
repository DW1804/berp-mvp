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
