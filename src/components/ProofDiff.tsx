import React, { useMemo, useState } from 'react';
import { Columns, RefreshCcw } from 'lucide-react';

function diffObjects(a: any, b: any, path = ''): string[] {
  const diffs: string[] = [];
  const keys = Array.from(new Set([...Object.keys(a || {}), ...Object.keys(b || {})]));
  keys.forEach((key) => {
    const p = path ? `${path}.${key}` : key;
    if (!(key in a)) {
      diffs.push(`+ ${p} (added) = ${JSON.stringify(b[key])}`);
    } else if (!(key in b)) {
      diffs.push(`- ${p} (removed) = ${JSON.stringify(a[key])}`);
    } else if (typeof a[key] === 'object' && a[key] !== null && typeof b[key] === 'object' && b[key] !== null) {
      diffs.push(...diffObjects(a[key], b[key], p));
    } else if (a[key] !== b[key]) {
      diffs.push(`~ ${p} changed: ${JSON.stringify(a[key])} → ${JSON.stringify(b[key])}`);
    }
  });
  return diffs;
}

export const ProofDiff: React.FC = () => {
  const [left, setLeft] = useState('');
  const [right, setRight] = useState('');
  const [diffs, setDiffs] = useState<string[]>([]);

  const compare = () => {
    try {
      const a = JSON.parse(left || '{}');
      const b = JSON.parse(right || '{}');
      setDiffs(diffObjects(a, b));
    } catch {
      setDiffs(['Unable to parse JSON.']);
    }
  };

  const reset = () => {
    setLeft('');
    setRight('');
    setDiffs([]);
  };

  const download = (filename: string, data: string, type = 'text/plain') => {
    const blob = new Blob([data], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const exportDiffs = (format: 'json' | 'csv') => {
    if (diffs.length === 0) return;
    if (format === 'json') {
      download(`proof-diff-${Date.now()}.json`, JSON.stringify(diffs, null, 2), 'application/json');
      return;
    }

    const csv = diffs.map(line => `"${line.replace(/"/g, '""')}"`).join('\n');
    download(`proof-diff-${Date.now()}.csv`, csv, 'text/csv');
  };

  const summary = useMemo(() => {
    if (diffs.length === 0) return 'No differences detected.';
    return `${diffs.length} differences found.`;
  }, [diffs]);

  return (
    <div className="bg-[#151619] border border-white/5 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
            <Columns className="w-3 h-3" /> Proof Diff Viewer
          </div>
          <div className="text-sm font-semibold text-white mt-1">Compare two proof snapshots</div>
        </div>
        <div className="text-[10px] font-mono text-white/40">Shows added/removed/changed fields</div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          value={left}
          onChange={(e) => setLeft(e.target.value)}
          placeholder="Paste first JSON payload here..."
          className="w-full min-h-[120px] bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs resize-none"
        />
        <textarea
          value={right}
          onChange={(e) => setRight(e.target.value)}
          placeholder="Paste second JSON payload here..."
          className="w-full min-h-[120px] bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs resize-none"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={compare}
          className="px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-lg text-[10px] uppercase tracking-widest flex items-center gap-2"
        >
          <RefreshCcw className="w-4 h-4" /> Compare
        </button>
        <button
          type="button"
          onClick={reset}
          className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] uppercase tracking-widest"
        >
          Reset
        </button>
        <button
          type="button"
          onClick={() => exportDiffs('json')}
          className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] uppercase tracking-widest"
          disabled={diffs.length === 0}
        >
          Export JSON
        </button>
        <button
          type="button"
          onClick={() => exportDiffs('csv')}
          className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] uppercase tracking-widest"
          disabled={diffs.length === 0}
        >
          Export CSV
        </button>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(diffs.join('\n'));
          }}
          className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] uppercase tracking-widest"
          disabled={diffs.length === 0}
        >
          Copy to Clipboard
        </button>
        <div className="text-[10px] text-white/40">{summary}</div>
      </div>

      <div className="mt-4 max-h-40 overflow-y-auto bg-black/40 border border-white/10 rounded-xl p-3 text-[10px] text-white/40">
        {diffs.length === 0 ? (
          <div className="italic">No differences to display.</div>
        ) : (
          diffs.map((line, idx) => (
            <div key={idx} className={line.startsWith('+') ? 'text-emerald-300' : line.startsWith('-') ? 'text-red-300' : 'text-white/70'}>
              {line}
            </div>
          ))
        )}
      </div>

      <div className="mt-4 text-[10px] text-white/40">
        Tip: Use this to validate proof snapshots or anchor payloads from different devices.
      </div>
    </div>
  );
};
