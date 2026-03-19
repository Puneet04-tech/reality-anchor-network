import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ShieldCheck, AlertTriangle, Activity } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface WatchdogSensorData {
  lat: number;
  lng: number;
  light?: number | null;
  heading?: number | null;
  magnetometer?: { x: number; y: number; z: number } | null;
  accuracy?: number;
  timestamp?: string;
}

interface WatchdogGuardianProps {
  data?: WatchdogSensorData | null;
}

export const WatchdogGuardian: React.FC<WatchdogGuardianProps> = ({ data }) => {
  const [alerts, setAlerts] = useState<string[]>([]);
  const lastSnapshot = useRef<WatchdogSensorData | null>(null);

  const status = useMemo(() => {
    return alerts.length > 0 ? 'alert' : 'nominal';
  }, [alerts]);

  useEffect(() => {
    if (!data) return;

    const now = new Date();
    const entries: string[] = [];

    // Detect sudden motion using magnetometer deltas
    if (data.magnetometer && lastSnapshot.current?.magnetometer) {
      const dx = data.magnetometer.x - lastSnapshot.current.magnetometer.x;
      const dy = data.magnetometer.y - lastSnapshot.current.magnetometer.y;
      const dz = data.magnetometer.z - lastSnapshot.current.magnetometer.z;
      const delta = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (delta > 3.5) {
        entries.push(`Sudden movement detected (${delta.toFixed(1)}g)`);
      }
    }

    // Light flicker detection
    if (typeof data.light === 'number' && typeof lastSnapshot.current?.light === 'number') {
      const change = Math.abs(data.light - lastSnapshot.current.light);
      if (change > 4) {
        entries.push(`Light fluctuation detected (${data.light.toFixed(1)}Hz)`);
      }
    }

    // GPS accuracy loss
    if (typeof data.accuracy === 'number' && data.accuracy > 30) {
      entries.push(`GPS accuracy degraded (${data.accuracy.toFixed(0)}m)`);
    }

    // Rapid heading changes
    if (typeof data.heading === 'number' && typeof lastSnapshot.current?.heading === 'number') {
      const headingDelta = Math.abs(data.heading - lastSnapshot.current.heading);
      if (headingDelta > 45) {
        entries.push(`Heading jump detected (${headingDelta.toFixed(0)}°)`);
      }
    }

    if (entries.length) {
      setAlerts(prev => [
        `${now.toLocaleTimeString()}: ${entries.join(' / ')}`,
        ...prev
      ].slice(0, 10));
    } else {
      // keep alerts but prune if too old
      setAlerts(prev => prev.slice(0, 10));
    }

    lastSnapshot.current = data;
  }, [data]);

  return (
    <div className="bg-[#151619] border border-white/5 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
            <ShieldCheck className="w-3 h-3" /> Watchdog Guardian
          </div>
          <div className="text-sm font-semibold text-white mt-1">Sensor integrity & tamper alerts</div>
        </div>
        <div className={cn(
          'text-[10px] font-mono uppercase tracking-widest',
          status === 'alert' ? 'text-amber-300' : 'text-emerald-400'
        )}>
          {status === 'alert' ? 'ALERT' : 'NOMINAL'}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <StatusCard
          label="Last Seen"
          value={data?.timestamp ? new Date(data.timestamp).toLocaleTimeString() : '—'}
          icon={<Activity className="w-4 h-4" />}
          status={status === 'alert' ? 'warning' : 'secure'}
        />
        <StatusCard
          label="Location"
          value={data ? `${data.lat.toFixed(4)}, ${data.lng.toFixed(4)}` : '—'}
          icon={<Activity className="w-4 h-4" />}
          status="secure"
        />
      </div>

      <div className="mt-4 bg-black/30 border border-white/10 rounded-xl p-3 max-h-44 overflow-y-auto">
        <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest mb-2">Recent Alerts</div>
        {alerts.length === 0 ? (
          <div className="text-[10px] text-white/30 italic">No anomalies detected yet.</div>
        ) : (
          <ul className="space-y-2">
            {alerts.map((alert, i) => (
              <li key={i} className="text-[10px] text-white/60">• {alert}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-3 text-[10px] text-white/40">
        Tip: Keep the device still during capture for stronger trust signals. The Watchdog will surface tampering patterns.
      </div>
    </div>
  );
};

const StatusCard = ({ label, value, icon, status }: any) => (
  <div className={cn(
    'bg-black/40 border border-white/10 rounded-xl p-3',
    status === 'warning' ? 'border-amber-500/20' : 'border-emerald-500/20'
  )}>
    <div className="flex items-center gap-2 text-[10px] font-mono text-white/40 mb-1">
      {icon}
      <span className="uppercase tracking-widest">{label}</span>
    </div>
    <div className={cn('text-sm font-mono', status === 'warning' ? 'text-amber-200' : 'text-white')}>{value}</div>
  </div>
);
