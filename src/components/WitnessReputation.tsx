import React, { useMemo } from 'react';
import { Star, Users, TrendingUp } from 'lucide-react';

export type ReputationRecord = {
  peerId: string;
  lastSeen: string; // ISO
  count: number;
  score: number;
  badge: string;
  badgeExplanation: string;
};

interface WitnessReputationProps {
  events: Array<{ peerId: string; timestamp: string; note: string }>;
}

export const WitnessReputation: React.FC<WitnessReputationProps> = ({ events }) => {
  const [filter, setFilter] = React.useState<'all' | 'highQuality' | 'recent'>('all');

  const records = useMemo<ReputationRecord[]>(() => {
    const byPeer: Record<string, { count: number; lastSeen: string; notes: string[] }> = {};
    events.forEach(e => {
      const existing = byPeer[e.peerId];
      if (!existing) {
        byPeer[e.peerId] = { count: 1, lastSeen: e.timestamp, notes: [e.note] };
      } else {
        existing.count += 1;
        existing.notes.push(e.note);
        if (new Date(e.timestamp) > new Date(existing.lastSeen)) {
          existing.lastSeen = e.timestamp;
        }
      }
    });

    const keywords = ['verified', 'authentic', 'confirmed', 'trusted', 'validated', 'signed'];

    const computeQuality = (notes: string[]) => {
      const all = notes.join(' ').toLowerCase();
      const lengthScore = Math.min(1, all.length / 120);
      const keywordCount = keywords.reduce((sum, kw) => sum + (all.includes(kw) ? 1 : 0), 0);
      const keywordScore = Math.min(1, keywordCount / 3);
      return Math.min(1, lengthScore * 0.5 + keywordScore * 0.5);
    };

    const list = Object.entries(byPeer).map(([peerId, info]) => {
      const ageMs = Date.now() - new Date(info.lastSeen).getTime();
      const recency = Math.max(0, 1 - Math.min(ageMs / (1000 * 60 * 60 * 24), 1));
      const activity = Math.min(1, info.count / 10);
      const quality = computeQuality(info.notes);
      const score = Math.min(1, recency * 0.4 + activity * 0.3 + quality * 0.3);

      const badge = score > 0.85 ? 'Trusted Witness' : score > 0.6 ? 'Reliable Witness' : 'Observer';
      const badgeExplanation = badge === 'Trusted Witness'
        ? 'High confidence: recent activity + strong quality signals.'
        : badge === 'Reliable Witness'
        ? 'Moderate confidence: consistent activity with good notes.'
        : 'Low confidence: infrequent or short witness notes.';

      return {
        peerId,
        lastSeen: info.lastSeen,
        count: info.count,
        score,
        badge,
        badgeExplanation,
      };
    });

    const filtered = list.filter(r => {
      if (filter === 'highQuality') return r.score > 0.65;
      if (filter === 'recent') return Date.now() - new Date(r.lastSeen).getTime() < 1000 * 60 * 60 * 24;
      return true;
    });

    return filtered.sort((a, b) => b.score - a.score);
  }, [events, filter]);

  return (
    <div className="bg-[#151619] border border-white/5 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
            <Users className="w-3 h-3" /> Witness Reputation
          </div>
          <div className="text-sm font-semibold text-white mt-1">Trust scores for witness peers</div>
        </div>
        <div className="text-[10px] font-mono text-white/40">Activity, recency & quality</div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard icon={<Star className="w-4 h-4" />} label="Peers" value={records.length} />
        <StatCard icon={<TrendingUp className="w-4 h-4" />} label="Active" value={records.filter(r => r.score > 0.5).length} />
        <StatCard icon={<Users className="w-4 h-4" />} label="Events" value={events.length} />
      </div>

      <div className="mt-4 flex flex-col sm:flex-row gap-2 items-start sm:items-center justify-between">
        <div className="text-[10px] text-white/40">Filter:</div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1 text-[10px] rounded-lg ${filter === 'all' ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/5 text-white/40'}`}
          >
            All
          </button>
          <button
            type="button"
            onClick={() => setFilter('highQuality')}
            className={`px-3 py-1 text-[10px] rounded-lg ${filter === 'highQuality' ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/5 text-white/40'}`}
          >
            High Quality
          </button>
          <button
            type="button"
            onClick={() => setFilter('recent')}
            className={`px-3 py-1 text-[10px] rounded-lg ${filter === 'recent' ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/5 text-white/40'}`}
          >
            Recent
          </button>
        </div>
      </div>

      <div className="mt-4 max-h-52 overflow-y-auto">
        {records.length === 0 ? (
          <div className="text-[10px] text-white/30 italic">No witness peers detected yet.</div>
        ) : (
          <div className="space-y-2">
            {records.map(rec => (
              <div key={rec.peerId} className="bg-white/5 border border-white/10 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-white font-semibold">Peer {rec.peerId}</div>
                  <div className="text-[10px] text-white/40">Score {(rec.score * 100).toFixed(0)}%</div>
                </div>
                <div className="mt-1 text-[10px] text-white/40">Events: {rec.count} • Last: {new Date(rec.lastSeen).toLocaleString()}</div>
                <div
                  className="mt-2 inline-flex items-center gap-2 text-[10px] px-2 py-1 rounded-full bg-white/10 text-white/60"
                  title={rec.badgeExplanation}
                >
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: rec.score > 0.85 ? '#34d399' : rec.score > 0.6 ? '#60a5fa' : '#f97316' }} />
                  {rec.badge}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const StatCard = ({ icon, label, value }: any) => (
  <div className="bg-black/40 border border-white/10 rounded-xl p-3 flex items-center gap-3">
    <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">{icon}</div>
    <div>
      <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">{label}</div>
      <div className="text-xl font-semibold text-white">{value}</div>
    </div>
  </div>
);
