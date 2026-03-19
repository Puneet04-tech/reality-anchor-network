import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Download, ListChecks } from 'lucide-react';

export interface AttestationQRProps {
  recentAnchors?: { id: string; timestamp: string; contractTerms?: { condition?: string } }[];
}

export const AttestationQR: React.FC<AttestationQRProps> = ({ recentAnchors = [] }) => {
  const [text, setText] = useState('');
  const [selectedAnchor, setSelectedAnchor] = useState<string | null>(null);
  const payload = useMemo(() => {
    if (selectedAnchor) return selectedAnchor;
    return text.trim();
  }, [selectedAnchor, text]);

  const copyPayload = async () => {
    try {
      await navigator.clipboard.writeText(payload);
    } catch {
      // ignore
    }
  };

  const downloadQr = () => {
    const svg = document.getElementById('attestation-qr');
    if (!svg) return;
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(svg);
    const blob = new Blob([svgStr], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attestation-qr-${Date.now()}.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-[#151619] border border-white/5 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest flex items-center gap-2">
            <ListChecks className="w-3 h-3" /> Attestation QR Generator
          </div>
          <div className="text-sm font-semibold text-white mt-1">Encode proof into a shareable QR</div>
        </div>
        <div className="text-[10px] font-mono text-white/40">Uses QR code standard (SVG export)</div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-black/40 border border-white/10 rounded-xl p-3">
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Payload</div>
          <textarea
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setSelectedAnchor(null);
            }}
            placeholder="Paste anchor JSON, HCS URL, or any attestation string..."
            className="mt-2 w-full min-h-[120px] bg-black/50 border border-white/10 rounded-lg p-2 text-white text-xs resize-none"
          />

          {recentAnchors.length > 0 && (
            <div className="mt-3">
              <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">Use recent anchor</div>
              <div className="mt-2 space-y-2 max-h-40 overflow-y-auto pr-1">
                {recentAnchors.map(anchor => (
                  <button
                    key={anchor.id}
                    type="button"
                    onClick={() => {
                      setSelectedAnchor(JSON.stringify({ id: anchor.id, timestamp: anchor.timestamp, payload: anchor.contractTerms ?? {} }));
                      setText('');
                    }}
                    className="w-full text-left bg-white/5 hover:bg-white/10 rounded-lg p-2 text-[10px] text-white flex items-center justify-between"
                  >
                    <span className="truncate">{anchor.contractTerms?.condition ?? 'Untitled'} • {new Date(anchor.timestamp).toLocaleDateString()}</span>
                    <span className="text-white/40">Select</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="bg-black/40 border border-white/10 rounded-xl p-3 flex flex-col items-center justify-between">
          <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">QR Preview</div>
          <div className="my-3 bg-black/70 p-4 rounded-xl">
            {payload ? (
              <QRCodeSVG id="attestation-qr" value={payload} size={168} fgColor="#34d399" bgColor="#0a0a0a" />
            ) : (
              <div className="text-[10px] text-white/30 italic">Enter a payload to generate QR</div>
            )}
          </div>
          <div className="w-full grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={copyPayload}
              disabled={!payload}
              className="py-2 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-40 rounded-lg text-[10px] uppercase tracking-widest flex items-center justify-center gap-2"
            >
              <Copy className="w-3 h-3" /> Copy
            </button>
            <button
              type="button"
              onClick={downloadQr}
              disabled={!payload}
              className="py-2 bg-emerald-500/10 hover:bg-emerald-500/20 disabled:opacity-40 rounded-lg text-[10px] uppercase tracking-widest flex items-center justify-center gap-2"
            >
              <Download className="w-3 h-3" /> Download
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 text-[10px] text-white/40">
        Tip: Use this QR to share a proof snapshot securely, or scan it into another device for offline verification.
      </div>
    </div>
  );
};
