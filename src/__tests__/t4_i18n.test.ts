import { describe, it, expect } from 'vitest';
import { loadSeedState } from '../engine/seedLoader';
import { evaluateGuard } from '../engine/guardEngine';
import { dictionaries, t, type Language } from '../engine/i18n';

describe('T4: Decoupled i18n & Contract Preservation Tests', () => {
  const seed = loadSeedState();

  it('preserves error_code, required_action, http_status and guard contracts across EN and VI', () => {
    for (const lang of ['EN', 'VI'] as const) {
      const res = evaluateGuard('EC-01', seed, {
        po: { qty_ordered: 100, qty_received: 90, tolerance_pct: seed.meta.tolerance_pct_grn },
      });
      expect(res.error_code).toBe('ERR_GRN_TOLERANCE');
      expect(res.guard_id).toBe('EC-01');
      expect(res.http_status).toBe(422);
      expect(res.severity).toBe('BLOCKED');
      expect(res.required_action).toBeDefined();

      const catalogEntry = seed.error_catalog['ERR_GRN_TOLERANCE'];
      expect(catalogEntry.error_code).toBe('ERR_GRN_TOLERANCE');
      expect(catalogEntry.required_action).toBeDefined();

      // UI dictionary check
      expect(t(lang as Language, 'title')).toBeDefined();
      expect(t(lang as Language, 'badge')).toBeDefined();
    }
  });

  it('has identical dictionary keys for both EN and VI', () => {
    const enKeys = Object.keys(dictionaries.EN).sort();
    const viKeys = Object.keys(dictionaries.VI).sort();
    expect(enKeys).toEqual(viKeys);
  });
});

