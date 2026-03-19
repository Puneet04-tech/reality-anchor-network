import React, { useEffect, useMemo, useState, useRef } from 'react';
import { CalendarDays, Clock, MapPin, ChevronLeft, ChevronRight, Play, Pause } from 'lucide-react';

export type TimelineItem = {
  id: string;
  timestamp: string;
  type: 'anchor' | 'witness';
  label: string;
  detail: string;
};

interface PhysicalTimelineProps {
  anchors: Array<{ id: string; timestamp: string; contractTerms?: { condition?: string } }>;
  witnesses: Array<{ peerId: string; timestamp: string; note: string }>;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export const PhysicalTimeline: React.FC<PhysicalTimelineProps> = ({ anchors, witnesses }) => {
  const [zoomHours, setZoomHours] = useState(24);
  const [playback, setPlayback] = useState(false);
  const [playTime, setPlayTime] = useState<number | null>(null);
  const [speed, setSpeed] = useState(1);

  const items = useMemo<TimelineItem[]>(() => {
    const list: TimelineItem[] = [];
    anchors.forEach(a => {
      list.push({
        id: `anchor-${a.id}`,
        timestamp: a.timestamp,
        type: 'anchor',
        label: a.contractTerms?.condition ?? 'Anchor',
        detail: JSON.stringify(a.contractTerms ?? {}, null, 0),
      });
    });
    witnesses.forEach(w => {
      list.push({
        id: `witness-${w.peerId}-${w.timestamp}`,
        timestamp: w.timestamp,
        type: 'witness',
        label: `Witness ${w.peerId}`,
        detail: w.note,
      });
    });

    return list.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }, [anchors, witnesses]);

  const earliest = items[0] ? new Date(items[0].timestamp).getTime() : Date.now();
  const latestEvent = items.length ? Math.max(...items.map(i => new Date(i.timestamp).getTime())) : Date.now();
  const now = Date.now();

  const currentTime = playback ? (playTime ?? earliest) : (playTime ?? now);
  const windowStart = currentTime - zoomHours * 60 * 60 * 1000;

  const visibleItems = useMemo(() => {
    return items.filter((item) => {
      const t = new Date(item.timestamp).getTime();
      return t >= windowStart && t <= currentTime;
    });
  }, [items, windowStart, currentTime]);

  const heatmap = useMemo(() => {
    const buckets = 30;
    const span = now - earliest || 1;
    const counts = new Array(buckets).fill(0);
    items.forEach(item => {
      const t = new Date(item.timestamp).getTime();
      const idx = Math.floor(((t - earliest) / span) * buckets);
      if (idx >= 0 && idx < buckets) counts[idx] += 1;
    });
    const max = Math.max(...counts, 1);
    const legend = counts.map((count, i) => ({
      bucket: i,
      count,
      level: Math.min(1, count / max),
    }));
    return {
      normalized: counts.map(c => c / max),
      legend,
    };
  }, [items, earliest, now]);

  const totalSpan = Math.max(1, Math.max(latestEvent, currentTime) - earliest);
  const percent = (timestamp: string) => {
    const t = new Date(timestamp).getTime();
    return ((t - earliest) / totalSpan) * 100;
  };

  const incrementZoom = (delta: number) => {
    setZoomHours(clamp(zoomHours + delta, 1, 168));
  };

  const playRef = useRef<number | null>(null);

  const downloadFile = (filename: string, data: string, type = 'text/plain') => {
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

  const exportTimeline = (format: 'json' | 'csv') => {
    const rows = visibleItems.map(item => ({
      timestamp: item.timestamp,
      type: item.type,
      label: item.label,
      detail: item.detail,
    }));

    if (format === 'json') {
      downloadFile(`timeline-${Date.now()}.json`, JSON.stringify(rows, null, 2), 'application/json');
      return;
    }

    const csvHeader = ['timestamp', 'type', 'label', 'detail'];
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const csvRows = [csvHeader.join(','), ...rows.map(r => [r.timestamp, r.type, r.label, r.detail].map(escape).join(','))];
    downloadFile(`timeline-${Date.now()}.csv`, csvRows.join('\n'), 'text/csv');
  };

  useEffect(() => {
    if (!playback) {
      if (playRef.current) {
        window.clearInterval(playRef.current);
        playRef.current = null;
      }
      return;
    }

    const start = playTime ?? earliest;
    setPlayTime(start);

    playRef.current = window.setInterval(() => {
      setPlayTime(prev => {
        const base = prev ?? start;
        const next = base + 1000 * 10 * speed;
        if (next > now) {
          setPlayback(false);
          return now;
        }
        return next;
      });
    }, 500);

    return () => {
      if (playRef.current) {
        window.clearInterval(playRef.current);
        playRef.current = null;
      }
    };
  }, [playback, speed, earliest, now, playTime]);

  const scrubPos = ((currentTime - earliest) / (now - earliest)) * 100;

  return (
    <div className="bg-[#151619] border border-white/5 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
            <CalendarDays className="w-3 h-3" /> Physical Evidence Timeline
          </div>
          <div className="text-sm font-semibold text-white mt-1">Chronological timeline with zoom</div>
        </div>
        <div className="text-[10px] font-mono text-white/40">Window: last {zoomHours}h</div>
      </div>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => incrementZoom(-6)}
            className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-[10px]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => incrementZoom(6)}
            className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-[10px]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <div className="text-[10px] text-white/40">Zoom range: 1–168h (1w)</div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlayback(prev => !prev)}
            className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] flex items-center gap-1"
          >
            {playback ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {playback ? 'Pause' : 'Play'}
          </button>
          <div className="flex items-center gap-1 text-[10px] text-white/40">
            <span>Speed:</span>
            <select
              value={speed}
              onChange={e => setSpeed(Number(e.target.value))}
              className="bg-black/50 border border-white/10 rounded-lg px-2 py-1 text-white text-[10px]"
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={2}>2x</option>
              <option value={4}>4x</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => exportTimeline('json')}
            className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-[10px]"
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => exportTimeline('csv')}
            className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-[10px]"
          >
            Export CSV
          </button>
        </div>
      </div>

      <div className="mt-4 bg-black/30 border border-white/10 rounded-xl p-3">
        <div className="relative h-24">
          {/* Heatmap background */}
          <div className="absolute inset-0 flex">
            {heatmap.normalized.map((opacity, i) => (
              <div
                key={i}
                className="h-full"
                style={{ width: `${100 / heatmap.normalized.length}%`, backgroundColor: `rgba(52, 211, 153, ${0.1 + opacity * 0.35})` }}
              />
            ))}
          </div>

          {/* Now marker */}
          <div className="absolute inset-y-0 right-0 w-px bg-white/40" />
          <div className="absolute -top-4 right-0 text-[10px] text-white/60">NOW</div>

          {visibleItems.length === 0 ? (
            <div className="text-[10px] text-white/30 italic">No events in the selected window.</div>
          ) : (
            visibleItems.map(item => {
              const t = new Date(item.timestamp).getTime();
              const isPast = t <= currentTime;
              return (
                <div
                  key={item.id}
                  className="absolute top-4 w-1 h-16 rounded-full"
                  style={{
                    left: `${percent(item.timestamp)}%`,
                    backgroundColor: item.type === 'anchor' ? '#34d399' : '#60a5fa',
                    opacity: isPast ? 1 : 0.4,
                    transform: isPast ? 'scale(1.1)' : 'scale(1)',
                    transition: 'opacity 0.2s, transform 0.2s',
                  }}
                >
                  <div className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] text-white/70 whitespace-nowrap">
                    {item.type === 'anchor' ? 'A' : 'W'}
                  </div>
                </div>
              );
            })
          )}

          {/* Scrub slider */}
          <div className="absolute inset-x-0 bottom-0 px-2 py-1">
            <input
              type="range"
              min={earliest}
              max={now}
              value={playTime ?? now}
              onChange={(e) => {
                setPlayback(false);
                setPlayTime(Number(e.target.value));
              }}
              className="w-full"
            />
            <div className="text-[10px] text-white/40 flex justify-between">
              <span>{new Date(playTime ?? now).toLocaleTimeString()}</span>
              <span>{new Date(now).toLocaleTimeString()}</span>
            </div>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-1 md:grid-cols-3 gap-2 text-[10px] text-white/40">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#34d399]" /> Anchor
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#60a5fa]" /> Witness
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-white/30" /> Heatmap:
            {heatmap.legend.slice(0, 4).map((l, i) => (
              <span key={i} className="inline-flex items-center gap-1">
                <span
                  className="w-3 h-3 rounded"
                  style={{ backgroundColor: `rgba(52, 211, 153, ${0.1 + l.level * 0.35})` }}
                />
                <span className="text-white/40">{l.count}</span>
              </span>
            ))}
            <span className="text-white/40">…</span>
          </div>
        </div>
      </div>

      <div className="mt-4 max-h-48 overflow-y-auto">
        {visibleItems.length === 0 ? (
          <div className="text-[10px] text-white/30 italic">No timeline entries for this range.</div>
        ) : (
          visibleItems.slice().reverse().map(item => (
            <div key={item.id} className="bg-white/5 border border-white/10 rounded-lg p-3 mb-2">
              <div className="flex items-center justify-between">
                <div className="text-[10px] text-white/40">{new Date(item.timestamp).toLocaleString()}</div>
                <div className="text-[10px] text-white/40 flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {item.type.toUpperCase()}
                </div>
              </div>
              <div className="text-sm text-white font-semibold mt-1">{item.label}</div>
              <div className="text-[10px] text-white/40 mt-1 truncate">{item.detail}</div>
            </div>
          ))
        )}
      </div>

      <div className="mt-3 text-[10px] text-white/40">
        Tip: Use zoom controls to focus on recent activity or see the full week timeline.
      </div>
    </div>
  );
};
