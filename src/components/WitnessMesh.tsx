import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { Copy, Link2, Users, MessageSquare, ShieldAlert } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function generateSessionId(length = 6) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = '';
  for (let i = 0; i < length; i++) {
    id += chars[Math.floor(Math.random() * chars.length)];
  }
  return id;
}

export type WitnessMessage = {
  id: string;
  sessionId: string;
  peerId: string;
  timestamp: string;
  note: string;
  sensorSnapshot?: {
    lat: number;
    lng: number;
    light?: number | null;
    heading?: number | null;
  };
};

export type WitnessEvent = {
  id: string;
  sessionId: string;
  peerId: string;
  timestamp: string;
  note: string;
  sensorSnapshot?: {
    lat: number;
    lng: number;
    light?: number | null;
    heading?: number | null;
  };
};

interface WitnessMeshProps {
  ws: WebSocket | null;
  sensorData?: {
    lat: number;
    lng: number;
    light?: number | null;
    heading?: number | null;
  } | null;
  onLog?: (msg: string) => void;
  onWitness?: (event: WitnessEvent) => void;
}

export const WitnessMesh: React.FC<WitnessMeshProps> = ({ ws, sensorData, onLog, onWitness }) => {
  const [sessionId, setSessionId] = useState(() => generateSessionId(6));
  const [peerId] = useState(() => generateSessionId(5));
  const [incoming, setIncoming] = useState<WitnessMessage[]>([]);
  const [note, setNote] = useState('');
  const [joinValue, setJoinValue] = useState('');
  const [status, setStatus] = useState<'idle' | 'connected' | 'disconnected'>('disconnected');

  const shareUrl = useMemo(() => {
    try {
      const u = new URL(window.location.href);
      u.searchParams.set('witness', sessionId);
      return u.toString();
    } catch {
      return window.location.href;
    }
  }, [sessionId]);

  const log = useCallback(
    (message: string) => {
      onLog?.(`Witness Mesh: ${message}`);
    },
    [onLog]
  );

  const sendWitness = useCallback(() => {
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      log('Unable to send witness message (WS disconnected)');
      return;
    }

    const payload = {
      type: 'witness',
      sessionId,
      peerId,
      timestamp: new Date().toISOString(),
      note: note.trim() || 'Witness check-in',
      sensorSnapshot: sensorData ? {
        lat: sensorData.lat,
        lng: sensorData.lng,
        light: sensorData.light,
        heading: sensorData.heading,
      } : undefined,
    };

    ws.send(JSON.stringify(payload));
    log(`Sent witness event (${payload.note})`);
    setNote('');
  }, [ws, sessionId, peerId, note, sensorData, log]);

  useEffect(() => {
    if (!ws) return;

    const handler = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (data?.type !== 'witness') return;
        if (data.sessionId !== sessionId) return;

        const message: WitnessMessage = {
          id: `${data.peerId}-${data.timestamp}`,
          sessionId: data.sessionId,
          peerId: data.peerId,
          timestamp: data.timestamp,
          note: data.note,
          sensorSnapshot: data.sensorSnapshot,
        };

        setIncoming(prev => {
          const exists = prev.some((m) => m.id === message.id);
          if (exists) return prev;
          return [message, ...prev].slice(0, 20);
        });

        log(`Witness received from ${data.peerId}`);
        onWitness?.(message);
      } catch {
        // ignore
      }
    };

    ws.addEventListener('message', handler);

    setStatus(ws.readyState === WebSocket.OPEN ? 'connected' : 'disconnected');

    const onOpen = () => setStatus('connected');
    const onClose = () => setStatus('disconnected');
    ws.addEventListener('open', onOpen);
    ws.addEventListener('close', onClose);

    return () => {
      ws.removeEventListener('message', handler);
      ws.removeEventListener('open', onOpen);
      ws.removeEventListener('close', onClose);
    };
  }, [ws, sessionId, log]);

  const copyToClipboard = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      log('Copied to clipboard');
    } catch {
      log('Failed to copy to clipboard');
    }
  };

  const joinSession = () => {
    const cleaned = joinValue.trim().toUpperCase();
    if (!cleaned) return;
    setSessionId(cleaned);
    setJoinValue('');
    log(`Joined session ${cleaned}`);
  };

  return (
    <div className="bg-[#151619] border border-white/5 rounded-xl p-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
            <Users className="w-3 h-3" /> Witness Mesh
          </div>
          <div className="text-sm font-semibold text-white mt-1">Secure multi‑device attestation</div>
        </div>
        <div className="text-[10px] font-mono text-white/40">Status: <span className={cn(
            status === 'connected' ? 'text-emerald-400' : 'text-yellow-400'
          )}>{status.toUpperCase()}</span></div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
        <div className="bg-black/40 border border-white/10 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Session ID</div>
          <div className="text-sm font-bold text-white mt-1 flex items-center justify-between gap-2">
            <span className="tracking-widest">{sessionId}</span>
            <button
              type="button"
              onClick={() => setSessionId(generateSessionId(6))}
              className="text-[10px] text-emerald-300 hover:text-emerald-100"
            >
              New
            </button>
          </div>
          <div className="mt-2 text-[10px] text-white/40">
            Share this code to invite witnesses (any device with the app).
          </div>
          <button
            type="button"
            onClick={() => copyToClipboard(sessionId)}
            className="mt-3 w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-lg text-[10px] uppercase tracking-widest"
          >
            <Copy className="w-3 h-3 inline-block mr-1" /> Copy Code
          </button>
        </div>

        <div className="bg-black/40 border border-white/10 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Join Session</div>
          <div className="mt-2 flex gap-2">
            <input
              value={joinValue}
              onChange={(e) => setJoinValue(e.target.value.toUpperCase())}
              placeholder="Enter session code"
              className="flex-1 px-3 py-2 bg-black/50 border border-white/10 rounded-lg text-white text-xs"
            />
            <button
              type="button"
              onClick={joinSession}
              className="px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-lg text-[10px] uppercase tracking-widest"
            >
              Join
            </button>
          </div>
          <div className="mt-2 text-[10px] text-white/40">You can also use <span className="font-mono">?witness=&lt;code&gt;</span> in the URL.</div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="bg-black/40 border border-white/10 rounded-xl p-3">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
              <MessageSquare className="w-3 h-3" /> Activity
            </div>
            <div className="text-[10px] font-mono text-white/40">{incoming.length} messages</div>
          </div>
          <div className="mt-3 space-y-2 max-h-44 overflow-y-auto pr-1">
            {incoming.length === 0 ? (
              <div className="text-[10px] text-white/30 italic">No witnesses yet. Send a note to get started.</div>
            ) : (
              incoming.map((msg) => (
                <div key={msg.id} className="bg-white/5 rounded-lg p-2">
                  <div className="flex items-center justify-between text-[10px] text-white/40">
                    <span>Peer {msg.peerId}</span>
                    <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div className="text-sm text-white mt-1">{msg.note}</div>
                  {msg.sensorSnapshot && (
                    <div className="text-[10px] text-white/40 mt-1">
                      {msg.sensorSnapshot.lat.toFixed(4)},{msg.sensorSnapshot.lng.toFixed(4)} • {msg.sensorSnapshot.light?.toFixed(2)}Hz
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-black/40 border border-white/10 rounded-xl p-3">
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
              <ShieldAlert className="w-3 h-3" /> Send Witness
            </div>
            <div className="text-[10px] font-mono text-white/40">Your ID: {peerId}</div>
          </div>

          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Describe what you see or your environment..."
            className="mt-3 w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs resize-none"
          />

          <button
            type="button"
            onClick={sendWitness}
            className="mt-3 w-full py-2 bg-emerald-500/10 hover:bg-emerald-500/20 rounded-lg text-[10px] uppercase tracking-widest"
          >
            <Link2 className="w-3 h-3 inline-block mr-1" /> Send Witness Event
          </button>
        </div>
      </div>

      <div className="mt-4 text-[10px] text-white/40">
        Tip: Invite multiple devices to the same session code to build a mesh of independent attestations.
      </div>
    </div>
  );
};
