import React, { useState } from 'react';
import { Link, Search, CheckCircle2, AlertTriangle } from 'lucide-react';

export const AnchorVerifier: React.FC = () => {
  const [topic, setTopic] = useState('');
  const [sequence, setSequence] = useState('');
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cacheInfo, setCacheInfo] = useState<string | null>(null);

  const CACHE_KEY = 'anchor-verifier-cache';

  const getCache = () => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  const setCache = (cache: Record<string, any>) => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch {
      // ignore
    }
  };

  const clearCache = () => {
    setCache({});
    setCacheInfo('Cache cleared.');
  };

  const verify = async () => {
    setCacheInfo(null);
    setError(null);
    setResult(null);
    setCacheInfo(null);

    if (!topic || !sequence) {
      setError('Enter a topic ID and sequence number to verify.');
      return;
    }

    const cacheKey = `${topic}:${sequence}`;
    const cache = getCache();

    setLoading(true);
    try {
      const network = process.env.HEDERA_NETWORK === 'mainnet' ? 'mainnet' : 'testnet';
      const mirror = network === 'mainnet'
        ? 'https://mainnet.mirrornode.hedera.com/api/v1'
        : 'https://testnet.mirrornode.hedera.com/api/v1';
      const url = `${mirror}/topics/${topic}/messages?sequenceNumber=${sequence}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error(`Mirror node responded ${res.status}`);
      const json = await res.json();

      const raw = json?.messages?.[0]?.message;
      const decoded = raw ? new TextDecoder().decode(Uint8Array.from(atob(raw), c => c.charCodeAt(0))) : null;

      const resultObj = { url, json, decoded, fetchedAt: new Date().toISOString() };
      setResult(resultObj);
      setCache({ ...cache, [cacheKey]: resultObj });
      setCacheInfo('Fresh result (cached).');
    } catch (err: any) {
      const cached = cache[cacheKey];
      if (cached) {
        setResult(cached);
        setCacheInfo('Offline: showing cached result.');
      } else {
        setError(err?.message ?? String(err));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-[#151619] border border-white/5 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
            <Link className="w-3 h-3" /> Anchor Verifier
          </div>
          <div className="text-sm font-semibold text-white mt-1">Check HCS topic + sequence validity</div>
        </div>
        <div className="text-[10px] font-mono text-white/40">Cross-check via mirror nodes</div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Topic ID (e.g. 0.0.12345)"
          className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs"
        />
        <input
          value={sequence}
          onChange={(e) => setSequence(e.target.value)}
          placeholder="Sequence number"
          className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs"
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={verify}
          className="px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-lg text-[10px] uppercase tracking-widest flex items-center gap-2"
          disabled={loading}
        >
          <Search className="w-4 h-4" /> Verify
        </button>
        <button
          type="button"
          onClick={clearCache}
          className="px-3 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] uppercase tracking-widest"
        >
          Clear Cache
        </button>
        {loading && <span className="text-[10px] text-white/40">Checking...</span>}
      </div>

      {error && (
        <div className="mt-4 flex items-center gap-2 text-[10px] text-red-300">
          <AlertTriangle className="w-4 h-4" /> {error}
        </div>
      )}

      {cacheInfo && (
        <div className="mt-4 flex items-center gap-2 text-[10px] text-yellow-200">
          <CheckCircle2 className="w-4 h-4" /> {cacheInfo}
        </div>
      )}

      {result && (
        <div className="mt-4 bg-black/40 border border-white/10 rounded-xl p-3 text-[10px] text-white/40">
          <div className="font-medium text-white mb-2">Verified Payload</div>
          <div className="mb-2">
            <strong>Mirror URL:</strong> <a className="text-emerald-200" href={result.url} target="_blank" rel="noreferrer">View in mirror node</a>
          </div>
          <div className="mb-2">
            <strong>Decoded message:</strong>
            <pre className="mt-1 max-h-40 overflow-y-auto rounded-lg bg-black/70 p-2 text-[10px]">{result.decoded}</pre>
          </div>
          <div className="mt-2 text-[10px] text-white/40">Cached at: {new Date(result.fetchedAt).toLocaleString()}</div>
        </div>
      )}

      <div className="mt-4 text-[10px] text-white/40">
        Tip: You can use this to confirm that an anchor hash truly exists on Hedera.
      </div>
    </div>
  );
};
