import { describe, it, expect } from 'vitest';
import { loadSeedState } from '../engine/seedLoader';
import { mutateReservation, previewGlJournal } from '../engine/reservationAndGl';

describe('T4: Reservation Mutation & GL Preview Engine', () => {
  const seed = loadSeedState();

  it('performs atomic mutation ACTIVE -> CONSUMED successfully', () => {
    const resId = 'RSV-WO003-01';
    const result = mutateReservation(seed, { reservation_id: resId, target_state: 'CONSUMED' });
    expect(result.success).toBe(true);
    const updated = result.reservations.find(r => r.reservation_id === resId);
    expect(updated?.allocation_state).toBe('CONSUMED');
    expect(updated?.qty_reserved).toBe(0);
  });

  it('blocks double consumption / invalid atomic transition (CONSUMED -> RELEASED)', () => {
    // First consume
    const step1 = mutateReservation(seed, { reservation_id: 'RSV-WO003-05', target_state: 'CONSUMED' });
    // Note: RSV-WO003-05 is already CONSUMED in seed state
    const step2 = mutateReservation(seed, { reservation_id: 'RSV-WO003-05', target_state: 'RELEASED' });
    expect(step2.success).toBe(false);
    expect(step2.error).toContain('already CONSUMED');
  });

  it('previews AVG costing journal entries correctly', () => {
    const preview = previewGlJournal(seed, 'AVG', 3250000);
    expect(preview.method).toBe('AVG');
    expect(preview.total_amount).toBe(3250000);
    expect(preview.lines.length).toBe(2);
    expect(preview.lines[0].debit).toBe(3250000);
    expect(preview.lines[0].account).toBe('1541');
  });

  it('previews STD costing with variance journal entries correctly', () => {
    const preview = previewGlJournal(seed, 'STD', 3250000);
    expect(preview.method).toBe('STD');
    expect(preview.lines.length).toBe(3);
    expect(preview.lines.some(l => l.account === '6321')).toBe(true);
  });

  it('previews FIFO costing journal entries correctly', () => {
    const preview = previewGlJournal(seed, 'FIFO', 3250000);
    expect(preview.method).toBe('FIFO');
    expect(preview.lines[0].debit).toBe(3250000);
  });

  it('previews Account 811 other expense journal entries correctly', () => {
    const preview = previewGlJournal(seed, '811', 150000);
    expect(preview.method).toBe('811');
    expect(preview.lines[0].account).toBe('811');
    expect(preview.lines[0].debit).toBe(150000);
  });
});
