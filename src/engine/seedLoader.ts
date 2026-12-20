import { z } from 'zod';
import seedData from '../../data/seed_state.v1.4.json';

export const MetaSchema = z.object({
  schema_version: z.string(),
  scenario_id: z.string(),
  simulation_date: z.string(),
  active_period_id: z.string(),
  tolerance_pct_grn: z.number(),
  import_policy: z.object({
    allow_raw_csv_overwrite_runtime_seed: z.boolean(),
    source_note: z.string(),
  }),
  invariants: z.object({
    lot_sum_matches_snapshot_on_initial: z.boolean(),
    reservation_mutation_mode: z.string(),
  }),
});

export const PeriodSchema = z.object({
  period_id: z.string(),
  status: z.enum(['OPEN', 'LOCKED']),
  locked_at: z.string().nullable(),
});

export const GlAccountsSchema = z.record(z.string(), z.string());

export const ErrorCatalogEntrySchema = z.object({
  error_code: z.string(),
  guard_id: z.string(),
  http_status: z.number(),
  severity: z.string(),
  trigger_condition: z.string(),
  required_action: z.string(),
});

export const ReservationSchema = z.object({
  reservation_id: z.string(),
  work_order_id: z.string().nullable().optional(),
  po_id: z.string().nullable().optional(),
  sku_id: z.string(),
  stock_source: z.string(),
  qty_reserved: z.number(),
  allocation_state: z.enum(['ACTIVE', 'CONSUMED', 'RELEASED']),
});


export const LotSchema = z.object({
  lot_id: z.string(),
  sku_id: z.string(),
  tracking_type: z.string().optional(),
  stock_source: z.string().optional(),
  expiry_date: z.string().optional(),
  qty_on_hand: z.number(),
  unit_cost: z.number().optional(),
  status: z.string(),
});

export const SerialUnitSchema = z.object({
  serial_batch_id: z.string(),
  sku_id: z.string(),
  tracking_type: z.string().optional(),
  stock_source: z.string().optional(),
  received_date: z.string().optional(),
  qty_on_hand: z.number(),
  unit_cost: z.number().optional(),
  status: z.string(),
});

export const InventorySnapshotSchema = z.object({
  stock_source: z.string(),
  sku_id: z.string(),
  qty_on_hand: z.number(),
  qty_reserved: z.number(),
  qty_available: z.number(),
});

export const SnapshotSchema = z.object({
  lots: z.array(LotSchema),
  serial_units: z.array(SerialUnitSchema),
  inventory_snapshots: z.array(InventorySnapshotSchema),
});

export const WorkOrderComponentSchema = z.object({
  sku_id: z.string(),
  qty_per_unit: z.number(),
  scrap_rate_pct: z.number(),
  issued_qty: z.number(),
  issue_method: z.string(),
  stock_source: z.string(),
  consumed_lots: z.array(z.object({
    lot_id: z.string(),
    qty_consumed: z.number(),
    unit_cost_layer: z.number(),
  })).optional(),
  consumed_serials: z.array(z.object({
    serial_batch_id: z.string(),
    qty_consumed: z.number(),
    unit_cost_layer: z.number(),
  })).optional(),
});

export const WorkOrderSchema = z.object({
  work_order_id: z.string(),
  period_id: z.string(),
  bom_id: z.string(),
  bom_version: z.string(),
  fg_sku_id: z.string(),
  wo_status: z.string(),
  planned_qty: z.number(),
  completed_fg_qty: z.number(),
  wip_qty: z.number(),
  scrap_control: z.object({
    scrap_qty: z.number(),
    scrap_reason: z.string().nullable(),
    manager_approved: z.boolean(),
  }),
  components: z.array(WorkOrderComponentSchema),
});

export const SeedStateSchema = z.object({
  meta: MetaSchema,
  periods: z.array(PeriodSchema),
  gl_accounts: GlAccountsSchema,
  error_catalog: z.record(z.string(), ErrorCatalogEntrySchema),
  reservations: z.array(ReservationSchema),
  initial_snapshot: SnapshotSchema,
  post_gi_state: SnapshotSchema,
  work_order: WorkOrderSchema,
});

export type SeedState = z.infer<typeof SeedStateSchema>;

export function loadSeedState(): SeedState {
  const result = SeedStateSchema.safeParse(seedData);
  if (!result.success) {
    throw new Error(`Invalid seed state v1.4: ${JSON.stringify(result.error.format())}`);
  }
  return result.data;
}

export function hydrateState(mode: 'initial' | 'post_gi' = 'initial'): SeedState {
  const seed = loadSeedState();
  if (mode === 'post_gi') {
    // Deep merge post_gi_state onto initial_snapshot
    return {
      ...seed,
      initial_snapshot: {
        lots: seed.post_gi_state.lots as any,
        serial_units: seed.post_gi_state.serial_units as any,
        inventory_snapshots: seed.post_gi_state.inventory_snapshots as any,
      },
    };
  }
  return seed;
}
