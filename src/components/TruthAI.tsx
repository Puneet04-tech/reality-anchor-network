import React, { useMemo, useState } from 'react';
import { Brain, Sparkles, Search } from 'lucide-react';

const KEYWORDS = [
  'contract',
  'agreement',
  'verify',
  'signature',
  'witness',
  'proof',
  'authentic',
  'fraud',
  'tamper',
  'trust',
];

function computeTruthScore(text: string) {
  const normalized = text.toLowerCase();
  const matches = KEYWORDS.filter(k => normalized.includes(k)).length;
  const density = Math.min(1, matches / (KEYWORDS.length * 0.5));
  const variety = new Set(normalized.match(/\w+/g) || []).size;
  const lexical = Math.min(1, variety / 150);
  return Math.min(1, 0.6 * density + 0.4 * lexical);
}

export const TruthAIAnalyzer: React.FC = () => {
  const [input, setInput] = useState('');
  const [score, setScore] = useState<number | null>(null);
  const [summary, setSummary] = useState<string>('');
  const [analysisLog, setAnalysisLog] = useState<string[]>([]);

  const resultText = useMemo(() => {
    if (score === null) return 'No analysis yet.';
    const pct = (score * 100).toFixed(1);
    return `Truth score: ${pct}% — ${score > 0.7 ? 'high confidence' : score > 0.4 ? 'medium confidence' : 'low confidence'}`;
  }, [score]);

  const analyze = () => {
    if (!input.trim()) {
      setAnalysisLog(prev => ['Enter some text to analyze.', ...prev].slice(0, 6));
      return;
    }

    const normalized = input.trim();
    const computed = computeTruthScore(normalized);
    setScore(computed);

    const terms = normalized
      .split(/\s+/)
      .filter(w => w.length > 4)
      .slice(0, 8)
      .join(' ');

    setSummary(`Key terms: ${terms}`);
    setAnalysisLog(prev => [`Analyzed ${normalized.length} chars.`, ...prev].slice(0, 6));
  };

  return (
    <div className="bg-[#151619] border border-white/5 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
            <Brain className="w-3 h-3" /> Truth AI Analyzer
          </div>
          <div className="text-sm font-semibold text-white mt-1">Assess textual truthworthiness</div>
        </div>
        <div className="text-[10px] font-mono text-white/40">AI heuristic scoring</div>
      </div>

      <div className="mt-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste contract text, notes, or claim statements here..."
          className="w-full min-h-[100px] bg-black/50 border border-white/10 rounded-lg p-3 text-white text-xs resize-none"
        />

        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={analyze}
            className="w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-lg text-[10px] uppercase tracking-widest flex items-center justify-center gap-2"
          >
            <Sparkles className="w-3 h-3" /> Analyze Truth
          </button>
          <button
            type="button"
            onClick={() => {
              setInput('');
              setScore(null);
              setSummary('');
              setAnalysisLog([]);
            }}
            className="w-full py-2 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] uppercase tracking-widest flex items-center justify-center gap-2"
          >
            <Search className="w-3 h-3" /> Reset
          </button>
        </div>

        <div className="mt-4 bg-black/30 border border-white/10 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Result</div>
          <div className="mt-1 text-sm text-white">{resultText}</div>
          {summary && <div className="mt-1 text-[10px] text-white/40">{summary}</div>}
        </div>

        <div className="mt-3 bg-black/30 border border-white/10 rounded-xl p-3 max-h-32 overflow-y-auto">
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest mb-2">Log</div>
          {analysisLog.length === 0 ? (
            <div className="text-[10px] text-white/30 italic">Run analysis to see logs.</div>
          ) : (
            analysisLog.map((entry, i) => (
              <div key={i} className="text-[10px] text-white/60">• {entry}</div>
            ))
          )}
        </div>
      </div>

      <div className="mt-4 text-[10px] text-white/40">
        Tip: Paste the exact contract terms extracted from the Reality Anchor proof to get a quick truth heuristic.
      </div>
    </div>
  );
};
