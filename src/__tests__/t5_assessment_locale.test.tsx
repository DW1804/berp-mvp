import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import { App } from '../components/App';
import { loadSeedState } from '../engine/seedLoader';

beforeEach(() => localStorage.removeItem('berp_lang'));
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

it('persists the locale and translates existing screen and audit copy without altering raw guard fields', () => {
  const original = loadSeedState().error_catalog.ERR_GRN_TOLERANCE;
  const { unmount } = render(<App />);
  expect(screen.getByRole('button', { name: 'EN' })).toHaveAttribute('aria-pressed', 'true');
  expect(document.documentElement.lang).toBe('en');
  click('Simulator');
  click('Evaluate guard');
  const enAudit = within(screen.getByRole('list', { name: 'Audit history' }));
  expect(enAudit.getByText(/EC-01 · BLOCKED · ERR_GRN_TOLERANCE \(422\)/)).toHaveTextContent('Keep the PO partial');
  expect(enAudit.getByText(original.required_action)).toHaveTextContent(original.required_action);
  expect(screen.getByText('Credit Raw Materials Inventory (AVG)')).toBeInTheDocument();

  click('VI');
  expect(screen.getByRole('button', { name: 'VI' })).toHaveAttribute('aria-pressed', 'true');
  expect(localStorage.getItem('berp_lang')).toBe('VI');
  expect(document.documentElement.lang).toBe('vi');
  const viAudit = within(screen.getByRole('list', { name: 'Nhật ký kiểm tra' }));
  expect(viAudit.getByText(/EC-01 · BLOCKED · ERR_GRN_TOLERANCE \(422\)/)).toHaveTextContent('Giữ PO ở trạng thái nhận một phần');
  expect(viAudit.getByText(original.required_action)).toHaveTextContent(original.required_action);
  expect(screen.getByText('Ghi Có tồn kho nguyên vật liệu (AVG)')).toBeInTheDocument();
  expect(screen.getByRole('columnheader', { name: 'Có' })).toBeInTheDocument();
  expect(screen.getByText('Mô phỏng / Chỉ phục vụ học tập')).toBeInTheDocument();
  expect(loadSeedState().error_catalog.ERR_GRN_TOLERANCE).toEqual(original);

  click('Đặt lại');
  expect(screen.getByRole('heading', { name: 'Kho hàng' })).toBeInTheDocument();
  expect(localStorage.getItem('berp_lang')).toBe('VI');
  unmount();
  render(<App />);
  expect(screen.getByRole('button', { name: 'VI' })).toHaveAttribute('aria-pressed', 'true');
  click('EN');
  expect(localStorage.getItem('berp_lang')).toBe('EN');
  expect(screen.getByRole('heading', { name: 'Warehouse' })).toBeInTheDocument();
});

it('checks live BLOCKED and GL answers, records Fit-Gap against current evidence, and clears exercise state on Reset', () => {
  render(<App />);
  click('Assessment');
  expect(screen.getByRole('heading', { name: 'Assessment' })).toBeInTheDocument();
  expect(screen.getByText(/Create a BLOCKED result/)).toBeInTheDocument();
  click('Simulator');
  fireEvent.click(screen.getByText('Lots'));
  fireEvent.click(screen.getByText('Serial batches'));
  expect(screen.getByText(/LOT-RAW009-2026A · RAW-009/)).toBeVisible();
  expect(screen.getByText(/SN-RAW010-FIFO-1 · RAW-010/)).toBeVisible();
  change('Inventory snapshot', 'post_gi');
  click('Evaluate guard');
  click('Release');
  click('811');
  change('Illustrative abnormal scrap value (VND)', '125');
  click('Assessment');

  expect(screen.getByText('ERR_GRN_TOLERANCE')).toBeInTheDocument();
  change('Choose the matching guard', 'EC-02');
  change('HTTP status', '422');
  click('Check BLOCKED answer');
  expect(screen.getByRole('status')).toHaveTextContent('Not quite');
  change('Choose the matching guard', 'EC-01');
  click('Check BLOCKED answer');
  expect(screen.getByRole('status')).toHaveTextContent('Correct');

  expect(screen.getByLabelText('Selected method')).toHaveValue('811');
  change('Your debit total (VND)', '125');
  change('Your credit total (VND)', '125');
  click('Check journal totals');
  expect(screen.getAllByRole('status')).toHaveLength(2);
  expect(screen.getAllByRole('status').every(node => node.textContent === 'Correct')).toBe(true);

  const reservation = within(screen.getByRole('group', { name: 'Review a reservation transition' }));
  expect(reservation.getByText(/RSV-WO003-01 · ACTIVE → RELEASED/)).toBeInTheDocument();
  expect(screen.getByText(/After goods issue \(GI\) · RAW-009 .*: 30 .*RAW-010 .*: 100/)).toBeInTheDocument();
  const glReview = within(screen.getByRole('group', { name: 'Review a balanced journal' }));
  const decision = glReview.getByLabelText('Fit/Gap decision');
  fireEvent.change(decision, { target: { value: 'fit' } });
  fireEvent.change(glReview.getByLabelText('Review notes'), { target: { value: 'Both sides match' } });
  change('Selected method', 'STD');
  expect(decision).toHaveValue('');
  expect(glReview.getByLabelText('Review notes')).toHaveValue('');
  expect(screen.getAllByRole('status')).toHaveLength(1);
  click('Simulator');
  expect(screen.getByRole('button', { name: 'STD' })).toHaveAttribute('aria-pressed', 'true');
  click('Assessment');
  expect(screen.getByLabelText('Choose the matching guard')).toHaveValue('EC-01');
  click('Reset');
  click('Assessment');
  expect(screen.getByText(/Create a BLOCKED result/)).toBeInTheDocument();
  expect(screen.getByLabelText('Selected method')).toHaveValue('AVG');
  expect(screen.getByLabelText('Your debit total (VND)')).toHaveValue(null);
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});
