import React, { useState, useRef, useEffect } from 'react';
import { EyeOff, Shield, Check, Trash2, Zap, Info, Download, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Mask {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string;
}

interface GhostProtocolProps {
  image: string;
  initialMasks?: Mask[];
  onComplete: (masks: Mask[]) => void;
}

export const GhostProtocol: React.FC<GhostProtocolProps> = ({ image, initialMasks = [], onComplete }) => {
  const [masks, setMasks] = useState<Mask[]>(initialMasks);
  const [autoMaskEnabled, setAutoMaskEnabled] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [draggedMaskId, setDraggedMaskId] = useState<number | null>(null);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [drawPreview, setDrawPreview] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const initialMasksRef = useRef<Mask[]>(initialMasks);

  // Sync initial masks if they change (and auto-mask is enabled)
  useEffect(() => {
    initialMasksRef.current = initialMasks;
    if (autoMaskEnabled && initialMasks.length > 0) {
      setMasks(initialMasks);
    }
  }, [initialMasks, autoMaskEnabled]);

  const handleComplete = async () => {
    setIsProcessing(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    onComplete(masks);
    setIsProcessing(false);
  };

  const removeMask = (id: number) => {
    setMasks(masks.filter(m => m.id !== id));
  };

  const startDrawMask = (x: number, y: number) => {
    setIsDrawing(true);
    setDrawStart({ x, y });
    setDrawPreview({ x, y, w: 0, h: 0 });
  };

  const updateDrawPreview = (x: number, y: number) => {
    if (!drawStart) return;
    const left = Math.min(drawStart.x, x);
    const top = Math.min(drawStart.y, y);
    const w = Math.abs(x - drawStart.x);
    const h = Math.abs(y - drawStart.y);
    setDrawPreview({ x: left, y: top, w, h });
  };

  const finishDrawMask = (x: number, y: number) => {
    if (!drawStart) return;
    const left = Math.min(drawStart.x, x);
    const top = Math.min(drawStart.y, y);
    const w = Math.abs(x - drawStart.x);
    const h = Math.abs(y - drawStart.y);

    if (w > 2 && h > 2) {
      const newMask: Mask = {
        id: Date.now() + Math.floor(Math.random() * 1000000),
        x: left,
        y: top,
        w,
        h,
        label: 'Custom',
      };
      setMasks(prev => [...prev, newMask]);
    }

    setIsDrawing(false);
    setDrawStart(null);
    setDrawPreview(null);
  };

  const startDragMask = (maskId: number, x: number, y: number) => {
    setDraggedMaskId(maskId);
    setDragStart({ x, y });
  };

  const moveDragMask = (x: number, y: number) => {
    if (!draggedMaskId || !dragStart) return;
    setMasks(prev => prev.map(mask => {
      if (mask.id !== draggedMaskId) return mask;
      const dx = x - dragStart.x;
      const dy = y - dragStart.y;
      return {
        ...mask,
        x: Math.min(100, Math.max(0, mask.x + dx)),
        y: Math.min(100, Math.max(0, mask.y + dy)),
      };
    }));
    setDragStart({ x, y });
  };

  const endDragMask = () => {
    setDraggedMaskId(null);
    setDragStart(null);
  };
  const clearAll = () => {
    setMasks([]);
  };

  const applySmartMask = (type: 'marksheet' | 'id' | 'generic') => {
    // This can still be useful for manual triggering of auto-logic
    // but the user wants "auto" so we mainly rely on initialMasks
    let smartMasks: Mask[] = [];
    const now = Date.now();
    
    if (type === 'marksheet') {
      smartMasks = [
        { id: now + 1, x: 5, y: 15, w: 20, h: 5, label: 'Roll Number' },
        { id: now + 2, x: 20, y: 20, w: 15, h: 6, label: 'Total Marks' },
      ];
    } else if (type === 'id') {
      smartMasks = [
        { id: now + 4, x: 10, y: 10, w: 30, h: 8, label: 'ID Number' },
        { id: now + 6, x: 70, y: 5, w: 20, h: 20, label: 'Photo' },
      ];
    } else {
      smartMasks = [
        { id: now + 7, x: 5, y: 5, w: 25, h: 10, label: 'Header Info' },
      ];
    }
    setMasks([...masks, ...smartMasks]);
  };

  const downloadRedacted = () => {
    const canvas = canvasRef.current;
    if (!canvas || !containerRef.current) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      
      ctx.drawImage(img, 0, 0);
      
      const rect = containerRef.current!.getBoundingClientRect();
      const scaleX = img.width / 100;
      const scaleY = img.height / 100;

      masks.forEach(mask => {
        const mx = (mask.x / 100) * img.width;
        const my = (mask.y / 100) * img.height;
        const mw = (mask.w / 100) * img.width;
        const mh = (mask.h / 100) * img.height;

        // Solid Black Background
        ctx.fillStyle = 'black';
        ctx.fillRect(mx, my, mw, mh);
        
        // Repeating XXXXXX
        ctx.fillStyle = '#10b981';
        const fontSize = Math.max(10, Math.min(20, mh * 0.5));
        ctx.font = `bold ${fontSize}px monospace`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        
        const text = "XXXXXX";
        const textWidth = ctx.measureText(text).width;
        const padding = 2;
        
        for (let y = my + mh/2; y < my + mh; y += fontSize + padding) {
           for (let x = mx + padding; x < mx + mw - padding; x += textWidth + padding) {
             ctx.fillText(text, x, y);
           }
        }
        // Fill top half too if needed, but let's just center it for now
        ctx.fillText(text, mx + padding, my + mh/2);
      });

      const link = document.createElement('a');
      link.download = 'reality_anchor_redacted.png';
      link.href = canvas.toDataURL();
      link.click();
    };
    img.src = image;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
            <EyeOff className="w-4 h-4 text-emerald-500" />
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-tight">Ghost Protocol</h3>
            <p className="text-[8px] text-white/40 font-mono uppercase">Selective Disclosure Engine</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setAutoMaskEnabled(prev => {
                const next = !prev;
                if (!next) {
                  setMasks([]);
                } else {
                  setMasks(initialMasksRef.current);
                }
                return next;
              });
            }}
            className={
              "px-3 py-1.5 text-[10px] font-bold rounded-lg flex items-center gap-2 transition-colors border " +
              (autoMaskEnabled
                ? "bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-400 border-emerald-500/20"
                : "bg-white/5 hover:bg-white/10 text-white/60 border-white/10")
            }
          >
            <Zap className={"w-3 h-3 " + (autoMaskEnabled ? "text-emerald-400" : "text-white/40")} />
            {autoMaskEnabled ? "Auto Mask: On" : "Auto Mask: Off"}
          </button>

          <div className="relative group/menu">
            <button
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/60 text-[10px] font-bold rounded-lg flex items-center gap-2 transition-colors border border-white/10"
            >
              <Zap className="w-3 h-3 text-yellow-500" />
              Smart Mask
            </button>
            <div className="absolute right-0 top-full mt-1 w-40 bg-[#0A0A0A] border border-white/10 rounded-lg shadow-xl opacity-0 invisible group-hover/menu:opacity-100 group-hover/menu:visible transition-all z-50 overflow-hidden">
              <button onClick={() => applySmartMask('marksheet')} className="w-full px-3 py-2 text-left text-[9px] text-white/60 hover:bg-white/5 hover:text-emerald-500 transition-colors border-b border-white/5">Marksheet / Certificate</button>
              <button onClick={() => applySmartMask('id')} className="w-full px-3 py-2 text-left text-[9px] text-white/60 hover:bg-white/5 hover:text-emerald-500 transition-colors border-b border-white/5">ID Card (Aadhar/PAN)</button>
              <button onClick={() => applySmartMask('generic')} className="w-full px-3 py-2 text-left text-[9px] text-white/60 hover:bg-white/5 hover:text-emerald-500 transition-colors">Legal / Land Deed</button>
            </div>
          </div>

          <button 
            onClick={clearAll}
            className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 text-[10px] font-bold rounded-lg flex items-center gap-2 transition-colors border border-red-500/20"
          >
            <X className="w-3 h-3" />
            Clear
          </button>
          <button 
            onClick={downloadRedacted}
            className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/60 text-[10px] font-bold rounded-lg flex items-center gap-2 transition-colors border border-white/10"
          >
            <Download className="w-3 h-3" />
            Download
          </button>
          <button 
            onClick={handleComplete}
            disabled={isProcessing}
            className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-900 disabled:text-emerald-500/50 text-black text-[10px] font-bold rounded-lg flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
          >
            {isProcessing ? (
              <div className="w-3 h-3 border-2 border-black/20 border-t-black animate-spin rounded-full" />
            ) : (
              <Check className="w-3 h-3" />
            )}
            {isProcessing ? 'Processing...' : 'Lock Reality'}
          </button>
        </div>
      </div>

      <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-lg p-3 flex items-start gap-3">
        <Info className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
        <p className="text-[10px] text-emerald-500/80 leading-relaxed">
          The Reality Engine has <span className="font-bold">automatically detected and masked</span> sensitive data. Review the redactions below before anchoring.
        </p>
      </div>

      <div 
        ref={containerRef}
        className="relative w-full bg-[#050505] rounded-xl overflow-hidden border border-white/10 shadow-2xl group"
      >
        <img 
          src={image} 
          className="w-full h-auto block opacity-80" 
          referrerPolicy="no-referrer" 
        />
        
        <div
          className="absolute inset-0"
          onPointerDown={(e) => {
            if (!containerRef.current) return;
            const rect = containerRef.current.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;
            startDrawMask(x, y);
          }}
          onPointerMove={(e) => {
            if (!containerRef.current) return;
            const rect = containerRef.current.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * 100;
            const y = ((e.clientY - rect.top) / rect.height) * 100;

            if (isDrawing) {
              updateDrawPreview(x, y);
            }

            if (draggedMaskId) {
              moveDragMask(x, y);
            }
          }}
          onPointerUp={() => {
            if (isDrawing && drawStart) {
              // finalize using current preview if available
              finishDrawMask(drawPreview?.x ?? drawStart.x, drawPreview?.y ?? drawStart.y);
            }
            if (draggedMaskId) {
              endDragMask();
            }
          }}
        />

        {drawPreview && (
          <div
            className="absolute border-2 border-dashed border-emerald-400 bg-emerald-500/10 pointer-events-none"
            style={{
              left: `${drawPreview.x}%`,
              top: `${drawPreview.y}%`,
              width: `${Math.max(1, drawPreview.w)}%`,
              height: `${Math.max(1, drawPreview.h)}%`,
            }}
          />
        )}

        <AnimatePresence>
          {masks.map(mask => (
            <motion.div 
              key={mask.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute bg-black border border-emerald-500/50 flex flex-wrap items-center justify-start overflow-hidden group/mask p-1 gap-1"
              style={{ 
                left: `${mask.x}%`, 
                top: `${mask.y}%`, 
                width: `${mask.w}%`, 
                height: `${mask.h}%` 
              }}
            >
              <div className="absolute inset-0 bg-black z-0 opacity-100" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.3)_0%,transparent_70%)] pointer-events-none z-10" />
              <div className="relative flex flex-wrap items-center justify-center gap-1 p-1 z-20 w-full h-full overflow-hidden">
                {Array.from({ length: Math.max(4, Math.ceil((mask.w * mask.h) / 200)) }).map((_, i) => (
                  <span key={i} className="text-[10px] font-mono text-emerald-500 font-bold tracking-tighter whitespace-nowrap pointer-events-none opacity-100 select-none">
                    XXXXXX
                  </span>
                ))}
              </div>
              
              {mask.label && (
                <div className="absolute top-0 left-0 px-1 bg-emerald-500 text-black text-[7px] font-bold uppercase rounded-br z-30">
                  {mask.label}
                </div>
              )}
              <button 
                onClick={(e) => { e.stopPropagation(); removeMask(mask.id); }}
                className="absolute top-0 right-0 p-1 bg-red-500 text-white rounded-bl opacity-0 group-hover/mask:opacity-100 transition-opacity z-30"
              >
                <Trash2 className="w-2.5 h-2.5" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      
      <canvas ref={canvasRef} className="hidden" />

      <div className="flex justify-between items-center text-[8px] font-mono text-white/20 uppercase tracking-widest">
        <span>Active Masks: {masks.length}</span>
        <span>Selective Disclosure Enabled</span>
      </div>
    </div>
  );
};
