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

const SnapshotPatchSchema = z.object({
  lots: z.array(LotSchema.partial().required({ lot_id: true, sku_id: true })),
  serial_units: z.array(SerialUnitSchema.partial().required({ serial_batch_id: true, sku_id: true })),
  inventory_snapshots: z.array(InventorySnapshotSchema.partial().required({ stock_source: true, sku_id: true })),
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
  post_gi_state: SnapshotPatchSchema,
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

function mergeRows<T extends object>(base: T[], patch: Partial<T>[], key: (row: Partial<T>) => string) {
  const rows = new Map<string, Partial<T>>(base.map(row => [key(row), { ...row }]));
  for (const row of patch) {
    const id = key(row);
    rows.set(id, { ...rows.get(id), ...row });
  }
  return [...rows.values()];
}

/** Overlay only the changed fields on matched rows, retaining unrelated inventory. */
export function mergeSnapshot(initial: z.infer<typeof SnapshotSchema>, patch: z.infer<typeof SnapshotPatchSchema>) {
  return SnapshotSchema.parse({
    lots: mergeRows(initial.lots, patch.lots, row => JSON.stringify([row.sku_id, row.lot_id])),
    serial_units: mergeRows(initial.serial_units, patch.serial_units, row => JSON.stringify([row.sku_id, row.serial_batch_id])),
    inventory_snapshots: mergeRows(initial.inventory_snapshots, patch.inventory_snapshots,
      row => JSON.stringify([row.sku_id, row.stock_source])),
  });
}

export function hydrateState(mode: 'initial' | 'post_gi' = 'initial'): SeedState {
  const seed = loadSeedState();
  return mode === 'post_gi'
    ? { ...seed, initial_snapshot: mergeSnapshot(seed.initial_snapshot, seed.post_gi_state) }
    : seed;
}
