import React, { useMemo, useState } from 'react';
import { ClipboardList, Plus, Trash2, Download } from 'lucide-react';

export type CustodyEvent = {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  notes: string;
};

function generateId() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16);
}

const formatDate = (date: Date) => date.toISOString();

export const ChainOfCustody: React.FC = () => {
  const [events, setEvents] = useState<CustodyEvent[]>([]);
  const [actor, setActor] = useState('');
  const [action, setAction] = useState('');
  const [notes, setNotes] = useState('');

  const addEvent = () => {
    if (!actor.trim() || !action.trim()) return;
    const next: CustodyEvent = {
      id: generateId(),
      timestamp: formatDate(new Date()),
      actor: actor.trim(),
      action: action.trim(),
      notes: notes.trim(),
    };
    setEvents(prev => [next, ...prev]);
    setActor('');
    setAction('');
    setNotes('');
  };

  const removeEvent = (id: string) => {
    setEvents(prev => prev.filter(e => e.id !== id));
  };

  const exportJson = () => {
    const payload = {
      chainOfCustody: events,
      generatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chain-of-custody-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const hash = useMemo(() => {
    const text = events.map(e => `${e.timestamp}|${e.actor}|${e.action}|${e.notes}`).join('\n');
    const bytes = new TextEncoder().encode(text);
    let hash = 0;
    for (const b of bytes) {
      hash = (hash * 31 + b) & 0xffffffff;
    }
    return hash.toString(16).padStart(8, '0');
  }, [events]);

  return (
    <div className="bg-[#151619] border border-white/5 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
            <ClipboardList className="w-3 h-3" /> Chain of Custody
          </div>
          <div className="text-sm font-semibold text-white mt-1">Build a tamper-evident custody timeline</div>
        </div>
        <div className="text-[10px] font-mono text-white/40">Integrity hash: {hash}</div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-3">
        <div className="bg-black/40 border border-white/10 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Add Event</div>
          <input
            value={actor}
            onChange={(e) => setActor(e.target.value)}
            placeholder="Actor (e.g., Alice)"
            className="mt-2 w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs"
          />
          <input
            value={action}
            onChange={(e) => setAction(e.target.value)}
            placeholder="Action (e.g., received)"
            className="mt-2 w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs"
          />
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes (optional)"
            rows={3}
            className="mt-2 w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs resize-none"
          />
          <button
            type="button"
            onClick={addEvent}
            className="mt-3 w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-lg text-[10px] uppercase tracking-widest flex items-center justify-center gap-2"
          >
            <Plus className="w-3 h-3" /> Add Event
          </button>
        </div>

        <div className="lg:col-span-2 bg-black/40 border border-white/10 rounded-xl p-3">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Timeline</div>
            <button
              type="button"
              onClick={exportJson}
              className="text-[10px] text-emerald-300 hover:text-emerald-100 flex items-center gap-1"
            >
              <Download className="w-3 h-3" /> Export
            </button>
          </div>
          <div className="mt-3 max-h-[220px] overflow-y-auto pr-1 space-y-2">
            {events.length === 0 ? (
              <div className="text-[10px] text-white/30 italic">No events yet. Add entries to build a custody chain.</div>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="bg-white/5 border border-white/10 rounded-lg p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-mono text-white/40">{new Date(ev.timestamp).toLocaleString()}</div>
                      <div className="text-sm font-semibold text-white mt-1">{ev.actor} — {ev.action}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeEvent(ev.id)}
                      className="text-[10px] text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  {ev.notes && <div className="text-[10px] text-white/40 mt-2">{ev.notes}</div>}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 text-[10px] text-white/40">
        Tip: Export the chain JSON to archive custody evidence alongside the Hedera anchor.
      </div>
    </div>
  );
};
