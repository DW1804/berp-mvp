import { useState, useEffect } from 'react';
import { hydrateState } from '../engine/seedLoader';
import { evaluateGuard, type GuardEvaluationRequest } from '../engine/guardEngine';
import { mutateReservation, previewGlJournal, previewInventoryReservations, type JournalPreviewResult } from '../engine/reservationAndGl';
import { t, type Language } from '../engine/i18n';

const guards = ['EC-01', 'EC-02', 'EC-03', 'EC-04', 'EC-05'] as const;
const methods = ['AVG', 'STD', 'FIFO', '811'] as const;
type Guard = (typeof guards)[number];
const panel = 'space-y-3 rounded-xl border border-slate-700 bg-slate-800 p-5';
const field = 'rounded border border-slate-500 bg-slate-900 p-2 text-slate-100';
const button = 'rounded bg-indigo-700 px-3 py-2 text-white hover:bg-indigo-600 transition-colors';
const money = (amount: number) => amount.toLocaleString();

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
  const [audit, setAudit] = useState<string[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem('berp_lang', lang);
    } catch {}
  }, [lang]);

  const toggleLang = () => setLang(l => l === 'EN' ? 'VI' : 'EN');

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
    setAudit(entries => [`${result.guard_id} · ${result.severity} · ${result.error_code} (${result.http_status}) · ${result.required_action}`, ...entries]);
  }
  function reservationAction(target_state: 'CONSUMED' | 'RELEASED') {
    const result = mutateReservation(seed, { reservation_id: settings.reservation, target_state });
    if (result.success) setReservations(result.reservations);
    setAudit(entries => [result.success ? `${settings.reservation} · ACTIVE → ${target_state}` : result.error ?? 'Reservation error', ...entries]);
  }

  return (
    <main className="min-h-screen space-y-6 bg-slate-900 p-5 text-slate-100">
      <header className={panel}>
        <h1 className="text-xl font-bold">BERP ERP Engine</h1>
        <p>{order.fg_sku_id} · {order.work_order_id} · seed {seed.meta.schema_version}</p>
        <button className={button} onClick={reset}>Reset</button>
      </header>
      <nav className="flex gap-2" aria-label="Sections">
        <button className={button} aria-pressed={tab === 'tracks'} onClick={() => setTab('tracks')}>Tracks</button>
        <button className={button} aria-pressed={tab === 'sim'} onClick={() => setTab('sim')}>Simulator</button>
      </nav>
      {tab === 'tracks' ? (
        <div className="grid gap-4 md:grid-cols-3">
          <section className={panel}><h2>Warehouse</h2><p>Follow stock on hand, active reservations, available quantities, and lot expiry before issuing materials.</p>
            <ul>{hydrateState().initial_snapshot.inventory_snapshots.map(row => <li key={stockKey(row)}>{row.sku_id} · QOH: {row.qty_on_hand} · Available: {row.qty_available}</li>)}</ul>
          </section>
          <section className={panel}><h2>Manufacturing / BOM / WIP</h2><p>{order.bom_id} · {order.bom_version} · WIP: {order.wip_qty}</p><p>Read the bill of materials and compare each planned component with issued stock.</p>
            <ul>{order.components.map(row => <li key={row.sku_id}>{row.sku_id} · Issued: {row.issued_qty}</li>)}</ul>
          </section>
          <section className={panel}><h2>Costing / GL</h2><p className="text-amber-300">{t(lang, 'badge')}</p><p>{t(lang, 'costingDesc')}</p>
            <ul>{Object.entries(seed.gl_accounts).map(([key, account]) => <li key={key}>{account} · {key.split('_').slice(1).join(' ')}</li>)}</ul>
          </section>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className={panel}><h2>Warehouse → Manufacturing</h2>
            <label>Inventory snapshot <select className={field} value={stage} onChange={e => setStage(e.target.value === 'post_gi' ? 'post_gi' : 'initial')}>
              <option value="initial">Initial v1.4</option><option value="post_gi">After goods issue (GI)</option>
            </select></label>
            <p>{order.bom_id} · {order.wo_status} · WIP: {order.wip_qty}</p>
            <ul>{stockRows.map(row => <li key={stockKey(row)}>{row.sku_id} · QOH: {row.qty_on_hand} · Reserved: {row.qty_reserved} · Available: {row.qty_available}</li>)}</ul>
            <label>Reservation <select className={field} value={settings.reservation} onChange={e => update('reservation', e.target.value)}>
              {currentReservations.map(row => <option key={row.reservation_id} value={row.reservation_id}>{row.reservation_id} · {row.sku_id} · {row.allocation_state} ({row.qty_reserved})</option>)}
            </select></label>
            <div className="flex gap-2">
              <button className={button} onClick={() => reservationAction('CONSUMED')}>Consume</button>
              <button className={button} onClick={() => reservationAction('RELEASED')}>Release</button>
            </div>
            <p className="text-sm">Reservation actions reflect the simulated hold in availability without posting a stock movement or journal entry.</p>
          </section>
          <section className={panel}><h2>Rule &amp; Audit Inspector</h2>
            <label>Guard <select className={field} value={settings.guard} onChange={e => update('guard', e.target.value as Guard)}>
              {guards.map(guard => <option key={guard}>{guard}</option>)}
            </select></label>
            {code && <p>{code.error_code} · {code.required_action}</p>}
            {settings.guard === 'EC-01' && <div className="grid gap-2">
              <label>Ordered quantity <input className={field} type="number" min={1} value={settings.ordered} onChange={e => update('ordered', Number(e.target.value))} /></label>
              <label>Received quantity <input className={field} type="number" min={0} value={settings.received} onChange={e => update('received', Number(e.target.value))} /></label>
            </div>}
            {settings.guard === 'EC-02' && <div className="grid gap-2">
              <label>Component <select className={field} value={settings.component} onChange={e => update('component', e.target.value)}>
                <option value="">Choose a component</option>{order.components.map(row => <option key={row.sku_id}>{row.sku_id}</option>)}
              </select></label>
              <label>Scrap quantity <input className={field} type="number" min={0} value={settings.scrap} onChange={e => update('scrap', Number(e.target.value))} /></label>
              <label>Scrap reason <input className={field} value={settings.reason} onChange={e => update('reason', e.target.value)} /></label>
              <label><input type="checkbox" checked={settings.approved} onChange={e => update('approved', e.target.checked)} /> Manager approved</label>
            </div>}
            {settings.guard === 'EC-03' && <label>Period <select className={field} value={settings.period} onChange={e => update('period', e.target.value)}>
              {seed.periods.map(p => <option key={p.period_id} value={p.period_id}>{p.period_id} · {p.status}</option>)}
            </select></label>}
            {settings.guard === 'EC-04' && <div className="grid gap-2">
              <label>Stock <select className={field} value={settings.stock} onChange={e => {
                update('stock', e.target.value); update('requestReservation', '');
              }}>{stockRows.map(row => <option key={stockKey(row)} value={stockKey(row)}>{row.sku_id} · {row.stock_source}</option>)}</select></label>
              <label>Quantity to issue <input className={field} type="number" min={1} value={settings.quantity} onChange={e => update('quantity', Number(e.target.value))} /></label>
              <label>Reservation for goods issue <select className={field} value={settings.requestReservation} onChange={e => update('requestReservation', e.target.value)}>
                <option value="">None</option>{requestReservations.map(row => <option key={row.reservation_id}>{row.reservation_id}</option>)}
              </select></label>
            </div>}
            {settings.guard === 'EC-05' && <label>Goods issue lot <select className={field} value={settings.lot} onChange={e => update('lot', e.target.value)}>
              {seed.initial_snapshot.lots.map(lot => <option key={lot.lot_id} value={lot.lot_id}>{lot.lot_id} · expires {lot.expiry_date}</option>)}
            </select></label>}
            <button className={button} type="button" disabled={
              (settings.guard === 'EC-01' && (settings.ordered <= 0 || settings.received < 0)) ||
              (settings.guard === 'EC-04' && settings.quantity <= 0)
            } onClick={runGuard}>Evaluate guard</button>
            <h3>Audit history</h3>
            <ol aria-label="Audit history" aria-live="polite">{audit.map((entry, index) => <li key={index}>{entry}</li>)}</ol>
          </section>
          <section className={panel}><h2>{t(lang, 'glPreview')}</h2><p className="text-amber-300">{t(lang, 'badge')}</p>
            <div className="flex gap-2">{methods.map(value => (
              <button key={value} className={button} aria-pressed={method === value} onClick={() => setMethod(value)}>{value}</button>
            ))}</div>
            <p className="text-sm">Educational preview using the cost layers recorded in the work order. STD uses an illustrative 95% of actual cost.</p>
            {method === '811' && <label>Illustrative abnormal scrap value (VND) <input className={field}
              type="number" min={0} value={scrapValue} onChange={e => setScrapValue(Math.max(0, Number(e.target.value)))} /></label>}
            <p>Simulated total: {money(gl.total_amount)} VND</p>
            <div className="overflow-x-auto"><table className="w-full text-left">
              <thead><tr><th>Account</th><th>Description</th><th>Debit</th><th>Credit</th></tr></thead>
              <tbody>{gl.lines.map((line, index) => <tr key={index}><td>{line.account}</td><td>{line.description}</td><td>{money(line.debit)}</td><td>{money(line.credit)}</td></tr>)}</tbody>
            </table></div>
          </section>
        </div>
      )}
    </main>
  );
}

export default App;
