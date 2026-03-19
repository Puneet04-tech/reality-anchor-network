import React, { useMemo, useState } from 'react';
import { Key, ShieldCheck, Code2, Download } from 'lucide-react';

function randomHex(length: number) {
  const bytes = new Uint8Array(length);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

function hashText(text: string) {
  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    hash = (hash * 31 + data[i]) & 0xffffffff;
  }
  return hash.toString(16).padStart(8, '0');
}

export const ZkProofSketch: React.FC = () => {
  const [statement, setStatement] = useState('');
  const [secret, setSecret] = useState('');
  const [proof, setProof] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<string>(() => randomHex(8));
  const [verifyResult, setVerifyResult] = useState<string | null>(null);

  const createProof = () => {
    const base = `${statement}|${secret}|${challenge}`;
    const p = hashText(base);
    setProof(p);
    setVerifyResult(null);
  };

  const verifyProof = () => {
    if (!proof) {
      setVerifyResult('No proof to verify.');
      return;
    }
    const base = `${statement}|${secret}|${challenge}`;
    const expected = hashText(base);
    setVerifyResult(expected === proof ? '✅ Proof valid' : '❌ Proof mismatch');
  };

  const exportProof = () => {
    if (!proof) return;
    const payload = {
      statement,
      proof,
      challenge,
      generatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zk-proof-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const actionLabel = proof ? 'Regenerate Proof' : 'Generate Proof';

  const proofId = useMemo(() => (proof ? proof.slice(0, 8) : '—'), [proof]);

  return (
    <div className="bg-[#151619] border border-white/5 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
            <Key className="w-3 h-3" /> ZK Proof Sketcher
          </div>
          <div className="text-sm font-semibold text-white mt-1">Simulate a zero-knowledge proof</div>
        </div>
        <div className="text-[10px] font-mono text-white/40">Challenge: {challenge}</div>
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-black/40 border border-white/10 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest mb-1">Statement</div>
          <textarea
            value={statement}
            onChange={(e) => setStatement(e.target.value)}
            placeholder="I possess the secret that matches this statement..."
            rows={4}
            className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs resize-none"
          />
        </div>
        <div className="bg-black/40 border border-white/10 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest mb-1">Secret</div>
          <input
            type="password"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="Enter secret (not shared)"
            className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs"
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={createProof}
          className="w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-lg text-[10px] uppercase tracking-widest flex items-center justify-center gap-2"
        >
          <ShieldCheck className="w-3 h-3" /> {actionLabel}
        </button>
        <button
          type="button"
          onClick={verifyProof}
          className="w-full py-2 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] uppercase tracking-widest flex items-center justify-center gap-2"
        >
          <Code2 className="w-3 h-3" /> Verify
        </button>
        <button
          type="button"
          onClick={exportProof}
          disabled={!proof}
          className="w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-40 rounded-lg text-[10px] uppercase tracking-widest flex items-center justify-center gap-2"
        >
          <Download className="w-3 h-3" /> Export Proof
        </button>
      </div>

      <div className="mt-4 bg-black/30 border border-white/10 rounded-xl p-3">
        <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Proof</div>
        <div className="mt-1 text-sm text-white">{proof ? proof : 'No proof generated yet.'}</div>
        <div className="mt-2 text-[10px] text-white/40">ID: {proofId}</div>
        {verifyResult && <div className="mt-2 text-[10px] text-emerald-300">{verifyResult}</div>}
      </div>

      <div className="mt-4 text-[10px] text-white/40">
        Tip: Use the same statement/secret across devices to independently generate matching proofs without revealing the secret.
      </div>
    </div>
  );
};
