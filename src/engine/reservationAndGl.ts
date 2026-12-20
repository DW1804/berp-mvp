import { SeedState } from './seedLoader';

export interface ReservationMutation {
  reservation_id: string;
  target_state: 'CONSUMED' | 'RELEASED';
}

export interface MutationResult {
  success: boolean;
  error?: string;
  reservations: SeedState['reservations'];
}

export function mutateReservation(seed: SeedState, mutation: ReservationMutation): MutationResult {
  const reservations = JSON.parse(JSON.stringify(seed.reservations)) as SeedState['reservations'];
  const res = reservations.find(r => r.reservation_id === mutation.reservation_id);

  if (!res) {
    return { success: false, error: `Reservation ${mutation.reservation_id} not found`, reservations: seed.reservations };
  }

  if (res.allocation_state !== 'ACTIVE') {
    return {
      success: false,
      error: `Atomic mutation error: Reservation ${mutation.reservation_id} is already ${res.allocation_state} (cannot transition ACTIVE -> ${mutation.target_state})`,
      reservations: seed.reservations,
    };
  }

  res.allocation_state = mutation.target_state;
  if (mutation.target_state === 'CONSUMED' || mutation.target_state === 'RELEASED') {
    res.qty_reserved = 0;
  }

  return { success: true, reservations };
}

export interface JournalEntryLine {
  account: string;
  debit: number;
  credit: number;
  description: string;
}

export interface JournalPreviewResult {
  method: 'AVG' | 'STD' | 'FIFO' | '811';
  lines: JournalEntryLine[];
  total_amount: number;
}

export function previewGlJournal(seed: SeedState, method: 'AVG' | 'STD' | 'FIFO' | '811', amountOverride?: number): JournalPreviewResult {
  const gl = seed.gl_accounts;
  let amount = amountOverride ?? 3250000; // default total value of issued materials in WO-2026-003 (e.g. 50 * 65000)
  let lines: JournalEntryLine[] = [];

  switch (method) {
    case 'AVG':
      lines = [
        { account: gl['1541_wip'], debit: amount, credit: 0, description: 'Issue Raw Materials to WIP (Weighted Average Costing)' },
        { account: gl['1521_raw_material'], debit: 0, credit: amount, description: 'Credit Raw Materials Inventory (AVG)' },
      ];
      break;

    case 'STD':
      const stdAmount = amount * 0.95; // Standard cost variance example
      const variance = amount - stdAmount;
      lines = [
        { account: gl['1541_wip'], debit: stdAmount, credit: 0, description: 'Issue Raw Materials to WIP (Standard Costing)' },
        { account: gl['6321_cogs_variance'], debit: variance, credit: 0, description: 'Material Cost Variance (Standard vs Actual)' },
        { account: gl['1521_raw_material'], debit: 0, credit: amount, description: 'Credit Raw Materials Inventory at Actual' },
      ];
      amount = stdAmount + variance;
      break;

    case 'FIFO':
      lines = [
        { account: gl['1541_wip'], debit: amount, credit: 0, description: 'Issue Raw Materials to WIP (First-In, First-Out Cost Layer)' },
        { account: gl['1521_raw_material'], debit: 0, credit: amount, description: 'Credit Raw Materials Inventory (FIFO Layers)' },
      ];
      break;

    case '811':
      lines = [
        { account: gl['811_other_expense'], debit: amount, credit: 0, description: 'Recognize Scrap / Abnormal Loss to Other Expense (Account 811)' },
        { account: gl['1541_wip'], debit: 0, credit: amount, description: 'Credit WIP for Abnormal Scrap Loss' },
      ];
      break;
  }

  return {
    method,
    lines,
    total_amount: amount,
  };
}
