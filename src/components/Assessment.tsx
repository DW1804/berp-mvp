import { useState } from 'react';
import type { GuardErrorResponse } from '../engine/guardEngine';
import { formatMoney, journalDescription, t, type Language, type MessageKey } from '../engine/i18n';
import type { JournalPreviewResult } from '../engine/reservationAndGl';
import type { SeedState } from '../engine/seedLoader';

type StockRows = SeedState['initial_snapshot']['inventory_snapshots'];
type Method = JournalPreviewResult['method'];
type Decision = '' | 'fit' | 'gap';
type Review = { basis: string; decision: Decision; notes: string };
interface Props {
  active: boolean;
  lang: Language;
  journal: JournalPreviewResult;
  setMethod: (method: Method) => void;
  blocked?: GuardErrorResponse;
  reservationEvidence?: { id: string; from?: string; target: string };
  stockRows: StockRows;
  stage: 'initial' | 'post_gi';
}
const methods = ['AVG', 'STD', 'FIFO', '811'] as const;
const ids = ['EC-01', 'EC-02', 'EC-03', 'EC-04', 'EC-05'];
const panel = 'space-y-3 rounded-xl border border-slate-700 bg-slate-800 p-5';
const field = 'rounded border border-slate-500 bg-slate-900 p-2 text-slate-100';
const button = 'rounded bg-indigo-700 px-3 py-2 text-white disabled:opacity-50';

export function Assessment({ active, lang, journal, setMethod, blocked, reservationEvidence, stockRows, stage }: Props) {
  const [guardAnswer, setGuardAnswer] = useState('');
  const [statusAnswer, setStatusAnswer] = useState('');
  const [guardCheck, setGuardCheck] = useState<{ result: GuardErrorResponse; correct: boolean }>();
  const [debitAnswer, setDebitAnswer] = useState('');
  const [creditAnswer, setCreditAnswer] = useState('');
  const [glCheck, setGlCheck] = useState<{ basis: string; correct: boolean }>();
  const [reviews, setReviews] = useState<Record<string, Review>>({});

  if (!active) return null;

  const l = (key: MessageKey) => t(lang, key);
  const money = (value: number) => formatMoney(lang, value);
  const debit = journal.lines.reduce((sum, row) => sum + row.debit, 0);
  const credit = journal.lines.reduce((sum, row) => sum + row.credit, 0);
  const near = (a: number, b: number) => Number.isFinite(a) && Math.abs(a - b) < 0.005;
  const journalKey = JSON.stringify([journal.method, journal.lines]);
  const moneyInput = (value: string) => value.trim() && Number.isFinite(Number(value)) && Number(value) >= 0;
  const checklist: Array<{ id: string; label: MessageKey; evidence: string; basis: string }> = [
    { id: 'blocked', label: 'reviewBlocked', evidence: blocked ? `${blocked.guard_id} · ${blocked.error_code} · ${blocked.http_status}` : '',
      basis: JSON.stringify(blocked ?? null) },
    { id: 'journal', label: 'reviewGl', evidence: `${journal.method} · ${l(near(debit, credit) ? 'balanced' : 'unbalanced')}`,
      basis: journalKey },
    { id: 'reservation', label: 'reviewReservation', evidence: reservationEvidence ? `${reservationEvidence.id} · ${reservationEvidence.from} → ${reservationEvidence.target}` : '',
      basis: JSON.stringify(reservationEvidence ?? null) },
    { id: 'inventory', label: 'reviewInventory', evidence: `${l(stage === 'initial' ? 'initial' : 'postGi')} · ${stockRows.map(row => `${row.sku_id} (${row.stock_source}): ${row.qty_on_hand}`).join(' · ')}`,
      basis: JSON.stringify([stage, stockRows]) },
  ];

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">{l('assessment')}</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={panel}>
          <h3>{l('readingBlocked')}</h3>
          {!blocked ? <p>{l('runBlocked')}</p> : <form className="grid gap-2" onSubmit={e => {
            e.preventDefault();
            setGuardCheck({ result: blocked, correct: guardAnswer === blocked.guard_id && Number(statusAnswer) === blocked.http_status });
          }}>
            <p>{l('currentError')}: <code>{blocked.error_code}</code></p>
            <p>{l('blockedPrompt')}</p>
            <label>{l('selectGuard')} <select className={field} value={guardAnswer} onChange={e => {
              setGuardAnswer(e.target.value);
              setGuardCheck(undefined);
            }}><option value="">—</option>{ids.map(id => <option key={id}>{id}</option>)}</select></label>
            <label>{l('httpStatus')} <input className={field} type="number" value={statusAnswer} onChange={e => {
              setStatusAnswer(e.target.value);
              setGuardCheck(undefined);
            }} /></label>
            <button type="submit" className={button} disabled={!guardAnswer || !statusAnswer.trim()}>{l('checkBlocked')}</button>
            {guardCheck?.result === blocked && <p role="status">{l(guardCheck.correct ? 'correct' : 'incorrect')}</p>}
          </form>}
        </section>
        <section className={panel}>
          <h3>{l('reconcileGl')}</h3>
          <p className="text-amber-300">{l('badge')}</p>
          <label>{l('selectedMethod')} <select className={field} value={journal.method} onChange={e => {
            const method = methods.find(value => value === e.target.value);
            if (method) setMethod(method);
            setGlCheck(undefined);
          }}>{methods.map(method => <option key={method}>{method}</option>)}</select></label>
          <div className="overflow-x-auto"><table className="w-full text-left">
            <thead><tr><th>{l('account')}</th><th>{l('description')}</th><th>{l('debit')}</th><th>{l('credit')}</th></tr></thead>
            <tbody>{journal.lines.map((row, i) => <tr key={i}>
              <td>{row.account}</td><td>{journalDescription(lang, row.description)}</td><td>{money(row.debit)}</td><td>{money(row.credit)}</td>
            </tr>)}</tbody>
          </table></div>
          <form className="grid gap-2" onSubmit={e => {
            e.preventDefault();
            setGlCheck({ basis: journalKey, correct: near(Number(debitAnswer), debit) && near(Number(creditAnswer), credit) });
          }}>
            <p>{l('reconcileDesc')}</p>
            <label>{l('expectedDebit')} <input className={field} type="number" min={0} step="any" value={debitAnswer} onChange={e => {
              setDebitAnswer(e.target.value);
              setGlCheck(undefined);
            }} /></label>
            <label>{l('expectedCredit')} <input className={field} type="number" min={0} step="any" value={creditAnswer} onChange={e => {
              setCreditAnswer(e.target.value);
              setGlCheck(undefined);
            }} /></label>
            <button type="submit" className={button} disabled={!moneyInput(debitAnswer) || !moneyInput(creditAnswer)}>{l('checkGl')}</button>
            {glCheck?.basis === journalKey && <p role="status">{l(glCheck.correct ? 'correct' : 'incorrect')}</p>}
          </form>
        </section>
      </div>
      <section className={panel}>
        <h3>{l('checklist')}</h3>
        <p>{l('checklistDesc')}</p>
        {checklist.map(row => {
          const current = reviews[row.id];
          const review = current?.basis === row.basis ? current : { basis: row.basis, decision: '' as Decision, notes: '' };
          const update = (changes: Partial<Review>) => setReviews(old => ({ ...old, [row.id]: { ...review, ...changes } }));
          return <fieldset key={row.id} className="grid gap-2 rounded border border-slate-600 p-2">
            <legend>{l(row.label)}</legend>
            <p>{l('evidence')}: {row.evidence || l('missingEvidence')}</p>
            <label>{l('decision')} <select className={field} value={review.decision} onChange={e => {
              const decision = e.target.value;
              if (decision === '' || decision === 'fit' || decision === 'gap') update({ decision });
            }}>
              <option value="">{l('pending')}</option><option value="fit" disabled={!row.evidence}>Fit</option><option value="gap">Gap</option>
            </select></label>
            <label>{l('notes')} <input className={field} value={review.notes} onChange={e => update({ notes: e.target.value })} /></label>
          </fieldset>;
        })}
      </section>
    </section>
  );
}
