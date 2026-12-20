import { SeedState } from './seedLoader';

export interface GuardEvaluationRequest {
  guard_id: string;
  context: {
    po?: {
      qty_ordered: number;
      qty_received: number;
      tolerance_pct: number;
    };
    wo?: {
      work_order_id: string;
      wo_status: string;
      planned_qty: number;
      components: Array<{
        sku_id: string;
        scrap_rate_pct: number;
      }>;
    };
    component_sku_id?: string;
    scrap_qty?: number;
    scrap_reason?: string | null;
    manager_approved?: boolean;
    period?: {
      status: string;
    };
    request?: {
      sku_id: string;
      stock_source: string;
      qty_to_issue: number;
      reservation_id?: string;
      active_lot_id?: string;
      doc_type?: string;
    };
    snapshot?: {
      qty_available: number;
      qty_reserved?: number;
    };
    reservations?: Array<{
      sku_id: string;
      stock_source: string;
      allocation_state: string;
      reservation_id: string;
      qty_reserved: number;
    }>;
    lots?: Array<{
      lot_id: string;
      tracking_type: string;
      expiry_date: string;
      status: string;
    }>;
    meta?: {
      simulation_date: string;
    };
  };
}

export interface GuardErrorResponse {
  error_code: string;
  guard_id: string;
  http_status: number;
  severity: string;
  required_action: string;
  passed: boolean;
}

export function evaluateGuard(guardId: string, seed: SeedState, req: GuardEvaluationRequest['context']): GuardErrorResponse {
  const errorCatalog = seed.error_catalog;
  let catalogEntry: SeedState['error_catalog'][string];

  switch (guardId) {
    case 'EC-01':
      catalogEntry = errorCatalog['ERR_GRN_TOLERANCE'];
      if (req.po) {
        const { qty_ordered, qty_received, tolerance_pct } = req.po;
        if (qty_received < qty_ordered) {
          const diffPct = ((qty_ordered - qty_received) / qty_ordered) * 100;
          if (diffPct > tolerance_pct) {
            return { ...catalogEntry, passed: false };
          }
        }
      }
      break;

    case 'EC-02':
      catalogEntry = errorCatalog['ERR_SCRAP_APPROVAL_REQ'];
      {
        const comp = req.wo?.components.find(c => c.sku_id === req.component_sku_id);
        if (!req.wo || !comp || req.scrap_qty === undefined || !Number.isFinite(req.scrap_qty)
          || req.scrap_qty < 0 || req.wo.planned_qty <= 0) {
          return { ...catalogEntry, passed: false };
        }
        const scrapPct = (req.scrap_qty / req.wo.planned_qty) * 100;
        if (scrapPct > comp.scrap_rate_pct && (!req.manager_approved || !req.scrap_reason?.trim())) {
          return { ...catalogEntry, passed: false };
        }
      }
      break;

    case 'EC-03':
      catalogEntry = errorCatalog['ERR_PERIOD_LOCKED'];
      if (req.period && req.period.status === 'LOCKED') {
        return { ...catalogEntry, passed: false };
      }
      if (req.wo && req.wo.wo_status === 'CLOSED') {
        return { ...catalogEntry, passed: false };
      }
      break;

    case 'EC-04':
      catalogEntry = errorCatalog['ERR_NEGATIVE_STOCK'];
      if (req.snapshot && req.request && req.reservations) {
        const { sku_id, stock_source, qty_to_issue, reservation_id } = req.request;
        const active = req.reservations.filter(r =>
          r.sku_id === sku_id && r.stock_source === stock_source && r.allocation_state === 'ACTIVE',
        );
        const activeTotal = active.reduce((sum, r) => sum + r.qty_reserved, 0);
        const ownHold = reservation_id
          ? active.find(r => r.reservation_id === reservation_id)?.qty_reserved ?? 0
          : 0;
        // qty_available already excludes the holds reported by the snapshot.
        const extraHolds = Math.max(0, activeTotal - (req.snapshot.qty_reserved ?? 0));
        const availableForRequest = req.snapshot.qty_available - extraHolds + ownHold;
        if (availableForRequest < qty_to_issue) {
          return { ...catalogEntry, passed: false };
        }
      }
      break;

    case 'EC-05':
      catalogEntry = errorCatalog['ERR_LOT_EXPIRED'];
      if (req.lots && req.request && req.meta) {
        const { active_lot_id, doc_type } = req.request;
        const lot = req.lots.find(l => l.lot_id === active_lot_id);
        if (lot && lot.tracking_type === 'LOT' && doc_type === 'GI') {
          if (req.meta.simulation_date > lot.expiry_date) {
            return { ...catalogEntry, passed: false };
          }
        }
      }
      break;

    default:
      throw new Error(`Unknown guard id: ${guardId}`);
  }

  // If no error triggered, return passed structure
  return {
    error_code: 'OK',
    guard_id: guardId,
    http_status: 200,
    severity: 'PASSED',
    required_action: 'None',
    passed: true,
  };
}
