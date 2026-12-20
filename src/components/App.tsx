import React, { useState } from 'react';
import { loadSeedState } from '../engine/seedLoader';
import { evaluateGuard } from '../engine/guardEngine';
import { previewGlJournal } from '../engine/reservationAndGl';

export function App() {
  const [tab, setTab] = useState<'tracks' | 'sim'>('tracks');
  const [seed, setSeed] = useState(() => loadSeedState());
  const [ord, setOrd] = useState(100);
  const [rec, setRec] = useState(90);
  const [res, setRes] = useState<any>(null);
  const [meth, setMeth] = useState<'AVG' | 'STD' | 'FIFO' | '811'>('AVG');

  const runG = () => setRes(evaluateGuard('EC-01', seed, { po: { qty_ordered: ord, qty_received: rec, tolerance_pct: 5 } }));
  const glP = previewGlJournal(seed, meth, 3250000);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-6 space-y-6">
      <header className="flex justify-between items-center bg-slate-800 p-4 rounded-xl border border-slate-700">
        <div>
          <h1 className="text-xl font-bold">BERP ERP Engine</h1>
          <p className="text-xs text-slate-400">Scenario: MVP_FG001_AIR_PURIFIER</p>
        </div>
        <button onClick={() => setSeed(loadSeedState())} className="px-3 py-2 bg-rose-600 text-white rounded text-xs">Reset</button>
      </header>
      <div className="flex gap-2 border-b border-slate-700 pb-3">
        <button onClick={() => setTab('tracks')} className={`px-4 py-2 rounded text-sm ${tab === 'tracks' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'}`}>Tracks</button>
        <button onClick={() => setTab('sim')} className={`px-4 py-2 rounded text-sm ${tab === 'sim' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300'}`}>Simulator</button>
      </div>
      {tab === 'tracks' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
            <h3 className="font-bold mb-3">Warehouse</h3>
            {seed.initial_snapshot.inventory_snapshots.map((s, i) => (
              <div key={i} className="bg-slate-900 p-2 rounded mb-2 flex justify-between text-xs">
                <span className="text-indigo-300">{s.sku_id}</span>
                <span className="text-emerald-400 font-bold">QOH: {s.qty_on_hand}</span>
              </div>
            ))}
          </div>
          <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
            <h3 className="font-bold mb-3">Manufacturing</h3>
            {seed.work_order.components.map((c, i) => (
              <div key={i} className="bg-slate-900 p-2 rounded mb-2 flex justify-between text-xs">
                <span className="text-emerald-300">{c.sku_id}</span>
                <span>Issued: {c.issued_qty}</span>
              </div>
            ))}
          </div>
          <div className="bg-slate-800 p-5 rounded-xl border border-slate-700 relative">
            <div className="absolute top-2 right-2 bg-amber-500/10 text-amber-300 text-[9px] px-2 py-0.5 rounded-full uppercase">Simulation / Educational only</div>
            <h3 className="font-bold mb-3">Costing & GL</h3>
            {Object.entries(seed.gl_accounts).slice(0, 5).map(([k, v], i) => (
              <div key={i} className="bg-slate-900 p-1.5 rounded mb-1.5 flex justify-between text-xs">
                <span>{k}</span><code className="text-purple-300">Acct {v}</code>
              </div>
            ))}
          </div>
        </div>
      )}
      {tab === 'sim' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-800 p-5 rounded-xl border border-slate-700 space-y-4">
            <div className="flex justify-between items-center"><h3 className="font-bold text-sm">Guard (EC-01)</h3>
            <button onClick={runG} className="px-3 py-1 bg-indigo-600 text-white rounded text-xs">Test</button></div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <input type="number" value={ord} onChange={e => setOrd(Number(e.target.value))} className="bg-slate-900 border border-slate-700 rounded p-1 text-white" />
              <input type="number" value={rec} onChange={e => setRec(Number(e.target.value))} className="bg-slate-900 border border-slate-700 rounded p-1 text-white" />
            </div>
            {res && <div className={`p-2 rounded text-xs ${res.passed ? 'bg-emerald-950 text-emerald-300' : 'bg-rose-950 text-rose-300'}`}>{res.error_code}: {res.required_action}</div>}
          </div>
          <div className="bg-slate-800 p-5 rounded-xl border border-slate-700 space-y-4 relative">
            <div className="absolute top-4 right-4 bg-amber-500/10 text-amber-300 text-[9px] px-2 py-0.5 rounded-full uppercase">Simulation / Educational only</div>
            <h3 className="font-bold text-sm">GL Preview</h3>
            <div className="flex gap-2">
              {(['AVG', 'STD', 'FIFO', '811'] as const).map(m => (
                <button key={m} onClick={() => setMeth(m)} className={`flex-1 py-1 rounded text-xs ${meth === m ? 'bg-purple-600 text-white' : 'bg-slate-700 text-slate-300'}`}>{m}</button>
              ))}
            </div>
            <div className="bg-slate-900 p-3 rounded border border-slate-700 space-y-2 text-xs">
              <div className="flex justify-between"><span>Total:</span><strong className="text-emerald-400 font-mono">{glP.total_amount.toLocaleString()} VND</strong></div>
              {glP.lines.map((l, i) => (
                <div key={i} className="bg-slate-800 p-2 rounded flex justify-between">
                  <div><span>Acct {l.account}</span><span className="block text-[10px] text-slate-400">{l.description}</span></div>
                  <div className="font-mono">{l.debit > 0 && <span className="text-emerald-400">Dr: {l.debit.toLocaleString()}</span>}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
export default App;
