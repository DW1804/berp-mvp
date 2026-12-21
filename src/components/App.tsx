import { useState, useEffect } from 'react';
import { hydrateState } from '../engine/seedLoader';
import { evaluateGuard, type GuardErrorResponse, type GuardEvaluationRequest } from '../engine/guardEngine';
import { mutateReservation, previewGlJournal, previewInventoryReservations, type JournalPreviewResult } from '../engine/reservationAndGl';
import { accountName, displayAction, formatMoney, journalDescription, t, type Language, type MessageKey } from '../engine/i18n';
import { Assessment } from './Assessment';

const guards = ['EC-01', 'EC-02', 'EC-03', 'EC-04', 'EC-05'] as const;
const methods = ['AVG', 'STD', 'FIFO', '811'] as const;
type Guard = (typeof guards)[number];
const panel = 'space-y-3 rounded-xl border border-slate-700 bg-slate-800 p-5';
const field = 'rounded border border-slate-500 bg-slate-900 p-2 text-slate-100';
const button = 'rounded bg-indigo-700 px-3 py-2 text-white hover:bg-indigo-600 transition-colors';
type AuditEvent =
  | { type: 'guard'; result: GuardErrorResponse }
  | { type: 'reservation'; id: string; from?: string; target: 'CONSUMED' | 'RELEASED'; success: boolean };

function fresh() {
  const seed = hydrateState();
  const snapshot = seed.initial_snapshot.inventory_snapshots[0];
  return {
    guard: 'EC-01' as Guard, ordered: 100, received: 90, scrap: 2, reason: '', approved: false,
    component: seed.work_order.components.find(c => c.sku_id === 'RAW-006')?.sku_id ?? '',
    period: seed.meta.active_period_id, stock: JSON.stringify([snapshot.sku_id, snapshot.stock_source]),
    quantity: 50, requestReservation: '', lot: seed.initial_snapshot.lots.find(l => l.status === 'EXPIRED')?.lot_id ?? '',
    reservation: seed.reservations.find(r => r.work_order_id === seed.work_order.work_order_id && r.allocation_state === 'ACTIVE')?.reservation_id ?? '',
  };
}

export function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('berp_lang');
      return saved === 'VI' ? 'VI' : 'EN';
    } catch {
      return 'EN';
    }
  });
  const [tab, setTab] = useState<'tracks' | 'sim' | 'assessment'>('tracks');
  const [stage, setStage] = useState<'initial' | 'post_gi'>('initial');
  const [settings, setSettings] = useState(fresh);
  const [method, setMethod] = useState<JournalPreviewResult['method']>('AVG');
  const [scrapValue, setScrapValue] = useState(0);
  const [reservations, setReservations] = useState(() => hydrateState().reservations);
  const [audit, setAudit] = useState<AuditEvent[]>([]);
  const [exerciseRound, setExerciseRound] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem('berp_lang', lang);
    } catch {
      // Language still switches for this session when storage is unavailable.
    }
    document.documentElement.lang = lang === 'VI' ? 'vi' : 'en';
  }, [lang]);

  const l = (key: MessageKey) => t(lang, key);
  const money = (value: number) => formatMoney(lang, value);

  const snapshot = hydrateState(stage);
  const seed = { ...snapshot, reservations };
  const order = seed.work_order;
  const stockRows = snapshot.initial_snapshot.inventory_snapshots.map(row =>
    previewInventoryReservations(row, snapshot.reservations, reservations),
  );
  const stockKey = (row: (typeof stockRows)[number]) => JSON.stringify([row.sku_id, row.stock_source]);
  const selectedStock = stockRows.find(row => stockKey(row) === settings.stock);
  const gl = previewGlJournal(seed, method, method === '811' ? scrapValue : undefined);
  const code = Object.values(seed.error_catalog).find(entry => entry.guard_id === settings.guard);
  const currentReservations = reservations.filter(r => r.work_order_id === order.work_order_id);
  const requestReservations = reservations.filter(r =>
    r.allocation_state === 'ACTIVE' && r.sku_id === selectedStock?.sku_id && r.stock_source === selectedStock?.stock_source,
  );
  const update = <K extends keyof typeof settings>(key: K, value: (typeof settings)[K]) =>
    setSettings(prev => ({ ...prev, [key]: value }));

  function reset() {
    setTab('tracks');
    setStage('initial');
    setSettings(fresh());
    setMethod('AVG');
    setScrapValue(0);
    setReservations(hydrateState().reservations);
    setAudit([]);
    setExerciseRound(round => round + 1);
  }

  function runGuard() {
    const contexts: Record<Guard, GuardEvaluationRequest['context']> = {
      'EC-01': { po: { qty_ordered: settings.ordered, qty_received: settings.received, tolerance_pct: seed.meta.tolerance_pct_grn } },
      'EC-02': { wo: order, component_sku_id: settings.component, scrap_qty: settings.scrap, scrap_reason: settings.reason, manager_approved: settings.approved },
      'EC-03': { wo: order, period: seed.periods.find(p => p.period_id === settings.period) },
      'EC-04': { snapshot: selectedStock, reservations, request: selectedStock && {
        sku_id: selectedStock.sku_id, stock_source: selectedStock.stock_source, qty_to_issue: settings.quantity, reservation_id: settings.requestReservation || undefined,
      } },
      'EC-05': { meta: seed.meta, lots: seed.initial_snapshot.lots.filter((lot): lot is typeof lot & { tracking_type: string; expiry_date: string } =>
        Boolean(lot.tracking_type && lot.expiry_date)),
        request: { sku_id: selectedStock?.sku_id ?? '', stock_source: selectedStock?.stock_source ?? '', qty_to_issue: settings.quantity, active_lot_id: settings.lot, doc_type: 'GI' },
      },
    };
    const result = evaluateGuard(settings.guard, seed, contexts[settings.guard]);
    setAudit(entries => [{ type: 'guard', result }, ...entries]);
  }
  function reservationAction(target_state: 'CONSUMED' | 'RELEASED') {
    const result = mutateReservation(seed, { reservation_id: settings.reservation, target_state });
    if (result.success) setReservations(result.reservations);
    const from = reservations.find(row => row.reservation_id === settings.reservation)?.allocation_state;
    setAudit(entries => [{ type: 'reservation', id: settings.reservation, from, target: target_state, success: result.success }, ...entries]);
  }

  return (
    <main className="min-h-screen space-y-6 bg-slate-900 p-5 text-slate-100">
      <header className={panel}>
        <h1 className="text-xl font-bold">{l('title')}</h1>
        <p>{order.fg_sku_id} · {order.work_order_id} · {l('seed')} {seed.meta.schema_version}</p>
        <button className={button} onClick={reset}>{l('reset')}</button>
        <div className="flex items-center gap-2" role="group" aria-label={l('language')}>
          <span aria-hidden="true">{l('toggleLang')}</span>
          <button className={button} type="button" lang="vi" aria-pressed={lang === 'VI'} onClick={() => setLang('VI')}>VI</button>
          <button className={button} type="button" lang="en" aria-pressed={lang === 'EN'} onClick={() => setLang('EN')}>EN</button>
        </div>
      </header>
      <nav className="flex gap-2" aria-label={l('sections')}>
        <button className={button} aria-pressed={tab === 'tracks'} onClick={() => setTab('tracks')}>{l('tracks')}</button>
        <button className={button} aria-pressed={tab === 'sim'} onClick={() => setTab('sim')}>{l('simulator')}</button>
        <button className={button} aria-pressed={tab === 'assessment'} onClick={() => setTab('assessment')}>{l('assessment')}</button>
      </nav>
      {tab === 'tracks' ? (
        <div className="grid gap-4 md:grid-cols-3">
          <section className={panel}><h2>{l('warehouse')}</h2><p>{l('warehouseDesc')}</p>
            <ul>{hydrateState().initial_snapshot.inventory_snapshots.map(row => <li key={stockKey(row)}>{row.sku_id} · {l('onHand')}: {row.qty_on_hand} · {l('available')}: {row.qty_available}</li>)}</ul>
          </section>
          <section className={panel}><h2>{l('mfg')}</h2><p>{order.bom_id} · {order.bom_version} · {l('wip')}: {order.wip_qty}</p><p>{l('mfgDesc')}</p>
            <ul>{order.components.map(row => <li key={row.sku_id}>{row.sku_id} · {l('issued')}: {row.issued_qty}</li>)}</ul>
          </section>
          <section className={panel}><h2>{l('costing')}</h2><p className="text-amber-300">{l('badge')}</p><p>{l('costingDesc')}</p>
            <ul>{Object.entries(seed.gl_accounts).map(([key, account]) => <li key={key}>{account} · {accountName(lang, account)}</li>)}</ul>
          </section>
        </div>
      ) : tab === 'sim' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className={panel}><h2>{l('warehouseToMfg')}</h2>
            <label>{l('inventorySnapshot')} <select className={field} value={stage} onChange={e => setStage(e.target.value === 'post_gi' ? 'post_gi' : 'initial')}>
              <option value="initial">{l('initial')}</option><option value="post_gi">{l('postGi')}</option>
            </select></label>
            <p>{order.bom_id} · {order.wo_status} · {l('wip')}: {order.wip_qty}</p>
            <ul>{stockRows.map(row => <li key={stockKey(row)}>{row.sku_id} · {l('onHand')}: {row.qty_on_hand} · {l('reserved')}: {row.qty_reserved} · {l('available')}: {row.qty_available}</li>)}</ul>
            <div className="grid gap-2 md:grid-cols-2">
              <details><summary>{l('lots')}</summary><ul>
                {seed.initial_snapshot.lots.map(lot => <li key={lot.lot_id}>
                  {lot.lot_id} · {lot.sku_id} · {l('onHand')}: {lot.qty_on_hand} · {l('expires')} {lot.expiry_date} · {lot.status}
                </li>)}
              </ul></details>
              <details><summary>{l('serialUnits')}</summary><ul>
                {seed.initial_snapshot.serial_units.map(row => <li key={row.serial_batch_id}>
                  {row.serial_batch_id} · {row.sku_id} · {l('onHand')}: {row.qty_on_hand} · {row.status}
                </li>)}
              </ul></details>
            </div>
            <label>{l('reservation')} <select className={field} value={settings.reservation} onChange={e => update('reservation', e.target.value)}>
              {currentReservations.map(row => <option key={row.reservation_id} value={row.reservation_id}>{row.reservation_id} · {row.sku_id} · {row.allocation_state} ({row.qty_reserved})</option>)}
            </select></label>
            <div className="flex gap-2">
              <button className={button} onClick={() => reservationAction('CONSUMED')}>{l('consume')}</button>
              <button className={button} onClick={() => reservationAction('RELEASED')}>{l('release')}</button>
            </div>
            <p className="text-sm">{l('reservationDesc')}</p>
          </section>
          <section className={panel}><h2>{l('inspector')}</h2>
            <label>{l('guard')} <select className={field} value={settings.guard} onChange={e => update('guard', e.target.value as Guard)}>
              {guards.map(guard => <option key={guard}>{guard}</option>)}
            </select></label>
            {code && <div>
              <p>{code.error_code} · {displayAction(lang, code)}</p>
              <details><summary>{l('contract')}</summary><p lang="vi">{code.required_action}</p></details>
            </div>}
            {settings.guard === 'EC-01' && <div className="grid gap-2">
              <label>{l('ordered')} <input className={field} type="number" min={1} value={settings.ordered} onChange={e => update('ordered', Number(e.target.value))} /></label>
              <label>{l('received')} <input className={field} type="number" min={0} value={settings.received} onChange={e => update('received', Number(e.target.value))} /></label>
            </div>}
            {settings.guard === 'EC-02' && <div className="grid gap-2">
              <label>{l('component')} <select className={field} value={settings.component} onChange={e => update('component', e.target.value)}>
                <option value="">{l('chooseComponent')}</option>{order.components.map(row => <option key={row.sku_id}>{row.sku_id}</option>)}
              </select></label>
              <label>{l('scrapQuantity')} <input className={field} type="number" min={0} value={settings.scrap} onChange={e => update('scrap', Number(e.target.value))} /></label>
              <label>{l('scrapReason')} <input className={field} value={settings.reason} onChange={e => update('reason', e.target.value)} /></label>
              <label><input type="checkbox" checked={settings.approved} onChange={e => update('approved', e.target.checked)} /> {l('approved')}</label>
            </div>}
            {settings.guard === 'EC-03' && <label>{l('period')} <select className={field} value={settings.period} onChange={e => update('period', e.target.value)}>
              {seed.periods.map(p => <option key={p.period_id} value={p.period_id}>{p.period_id} · {p.status}</option>)}
            </select></label>}
            {settings.guard === 'EC-04' && <div className="grid gap-2">
              <label>{l('stock')} <select className={field} value={settings.stock} onChange={e => {
                update('stock', e.target.value); update('requestReservation', '');
              }}>{stockRows.map(row => <option key={stockKey(row)} value={stockKey(row)}>{row.sku_id} · {row.stock_source}</option>)}</select></label>
              <label>{l('quantity')} <input className={field} type="number" min={1} value={settings.quantity} onChange={e => update('quantity', Number(e.target.value))} /></label>
              <label>{l('reservationForGi')} <select className={field} value={settings.requestReservation} onChange={e => update('requestReservation', e.target.value)}>
                <option value="">{l('none')}</option>{requestReservations.map(row => <option key={row.reservation_id}>{row.reservation_id}</option>)}
              </select></label>
            </div>}
            {settings.guard === 'EC-05' && <label>{l('giLot')} <select className={field} value={settings.lot} onChange={e => update('lot', e.target.value)}>
              {seed.initial_snapshot.lots.map(lot => <option key={lot.lot_id} value={lot.lot_id}>{lot.lot_id} · {l('expires')} {lot.expiry_date}</option>)}
            </select></label>}
            <button className={button} type="button" disabled={
              (settings.guard === 'EC-01' && (settings.ordered <= 0 || settings.received < 0)) ||
              (settings.guard === 'EC-04' && settings.quantity <= 0)
            } onClick={runGuard}>{l('evaluate')}</button>
            <h3>{l('audit')}</h3>
            <ol aria-label={l('audit')} aria-live="polite">{audit.map((entry, index) => <li key={audit.length - index}>
              {entry.type === 'guard' ? <div>
                <p>{entry.result.guard_id} · {entry.result.severity} · {entry.result.error_code} ({entry.result.http_status}) · {displayAction(lang, entry.result)}</p>
                {!entry.result.passed && <details><summary>{l('contract')}</summary><p lang="vi">{entry.result.required_action}</p></details>}
              </div> : entry.success ? `${entry.id} · ${entry.from} → ${entry.target}`
                : `${entry.id} · ${l('reservationFailed')} · ${entry.from ? `${l('already')} ${entry.from}` : l('reservationMissing')}`}
            </li>)}</ol>
          </section>
          <section className={panel}><h2>{l('glPreview')}</h2><p className="text-amber-300">{l('badge')}</p>
            <div className="flex gap-2">{methods.map(value => (
              <button key={value} className={button} aria-pressed={method === value} onClick={() => setMethod(value)}>{value}</button>
            ))}</div>
            <p className="text-sm">{l('glDesc')}</p>
            {method === '811' && <label>{l('abnormalScrap')} <input className={field}
              type="number" min={0} value={scrapValue} onChange={e => setScrapValue(Math.max(0, Number(e.target.value)))} /></label>}
            <p>{l('total')}: {money(gl.total_amount)} VND</p>
            <div className="overflow-x-auto"><table className="w-full text-left">
              <thead><tr><th>{l('account')}</th><th>{l('description')}</th><th>{l('debit')}</th><th>{l('credit')}</th></tr></thead>
              <tbody>{gl.lines.map((line, index) => <tr key={index}><td>{line.account}</td><td>{journalDescription(lang, line.description)}</td><td>{money(line.debit)}</td><td>{money(line.credit)}</td></tr>)}</tbody>
            </table></div>
          </section>
        </div>
      ) : null}
      <div hidden={tab !== 'assessment'}>
        <Assessment key={exerciseRound} active={tab === 'assessment'} lang={lang} journal={gl} setMethod={setMethod}
          blocked={audit.find((event): event is Extract<AuditEvent, { type: 'guard' }> => event.type === 'guard' && !event.result.passed)?.result}
          reservationEvidence={audit.find((event): event is Extract<AuditEvent, { type: 'reservation' }> => event.type === 'reservation' && event.success)}
          stockRows={stockRows} stage={stage} />
      </div>
    </main>
  );
}

export default App;
