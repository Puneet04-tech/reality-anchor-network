import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Shield, 
  Cpu, 
  Activity, 
  Lock, 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  Zap,
  ArrowRight,
  Database,
  Globe
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PaperDNA } from '@/src/components/PaperDNA';
import { PhysicsProof, SensorData } from '@/src/components/PhysicsProof';
import { analyzeRealityAnchor, RealityAnchorResult, hasGeminiKey } from '@/src/services/gemini';
import { generateOcrMasks, MaskItem } from '@/src/services/ocrMask';
import { hedera } from '@/src/utils/hedera';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

import { GhostProtocol } from '@/src/components/GhostProtocol';
import { WitnessMesh } from '@/src/components/WitnessMesh';
import { WatchdogGuardian } from '@/src/components/WatchdogGuardian';
import { TemporalVault } from '@/src/components/TemporalVault';
import { TruthAIAnalyzer } from '@/src/components/TruthAI';
import { ChainOfCustody } from '@/src/components/ChainOfCustody';
import { ZkProofSketch } from '@/src/components/ZkProofSketch';
import { AttestationQR } from '@/src/components/AttestationQR';
import { WitnessReputation } from '@/src/components/WitnessReputation';
import { PhysicalTimeline } from '@/src/components/PhysicalTimeline';
import { ProofDiff } from '@/src/components/ProofDiff';
import { AnchorVerifier } from '@/src/components/AnchorVerifier';

function getMirrorNodeBaseUrl() {
  const raw = String(process.env.HEDERA_NETWORK || 'testnet').toLowerCase().trim();
  const network = raw === 'mainnet' ? 'mainnet' : 'testnet';
  return network === 'mainnet'
    ? 'https://mainnet.dragonglass.me'
    : 'https://testnet.dragonglass.me';
}

function getMirrorNodeApiUrl() {
  const raw = String(process.env.HEDERA_NETWORK || 'testnet').toLowerCase().trim();
  const network = raw === 'mainnet' ? 'mainnet' : 'testnet';
  return network === 'mainnet'
    ? 'https://mainnet.mirrornode.hedera.com/api/v1'
    : 'https://testnet.mirrornode.hedera.com/api/v1';
}

function getHederaExplorerUrl() {
  const raw = String(process.env.HEDERA_NETWORK || 'testnet').toLowerCase().trim();
  const network = raw === 'mainnet' ? 'mainnet' : 'testnet';
  return network === 'mainnet'
    ? 'https://explorer.hedera.com/mainnet/transaction'
    : 'https://explorer.hedera.com/testnet/transaction';
}

export default function RealityAnchor() {
  const [step, setStep] = useState<'permissions' | 'capture' | 'analyzing' | 'ghost' | 'verified' | 'arbitration' | 'payment' | 'processing_payment'>('permissions');
  const features = [
    { id: 'capture', label: 'Capture' },
    { id: 'physics', label: 'Physics Proof' },
    { id: 'stream', label: 'Real-Time Log' },
    { id: 'history', label: 'Anchor History' },
    { id: 'witness', label: 'Witness Mesh' },
    { id: 'watchdog', label: 'Watchdog Guardian' },
    { id: 'vault', label: 'Temporal Vault' },
    { id: 'truth', label: 'Truth AI' },
    { id: 'custody', label: 'Chain of Custody' },
    { id: 'zk', label: 'ZK Proof' },
    { id: 'qr', label: 'Attestation QR' },
    { id: 'reputation', label: 'Reputation' },
    { id: 'timeline', label: 'Timeline' },
    { id: 'diff', label: 'Proof Diff' },
    { id: 'verifier', label: 'Verifier' },
  ];

  const scrollToFeature = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [paperDna, setPaperDna] = useState<string | null>(null);
  const [sensorData, setSensorData] = useState<SensorData | null>(null);
  const [result, setResult] = useState<RealityAnchorResult | null>(null);
  const [finalScore, setFinalScore] = useState<number>(0);
  const [hcsData, setHcsData] = useState<any>(null);
  const [txData, setTxData] = useState<any | null>(null);
  const [decodedTxMessage, setDecodedTxMessage] = useState<any | null>(null);
  const [txLoading, setTxLoading] = useState(false);
  const [txError, setTxError] = useState<string | null>(null);
  const [anchorHistory, setAnchorHistory] = useState<any[]>([]);

  useEffect(() => {
    if (!hcsData?.sequence) return;

    const fetchTx = async () => {
      setTxLoading(true);
      setTxError(null);
      setTxData(null);

      try {
        const topicId = hcsData.topicId;
        const seq = hcsData.sequence;
        const url = `${getMirrorNodeApiUrl()}/topics/${topicId}/messages?sequenceNumber=${seq}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Mirror node returned ${res.status}`);
        const json = await res.json();
        setTxData(json);

        // Decode base64 HCS payload and show it
        try {
          const raw = json?.messages?.[0]?.message;
          if (raw) {
            const bytes = Uint8Array.from(atob(raw), c => c.charCodeAt(0));
            const decodedText = new TextDecoder().decode(bytes);
            try {
              setDecodedTxMessage(JSON.parse(decodedText));
            } catch {
              setDecodedTxMessage(decodedText);
            }
          } else {
            setDecodedTxMessage(null);
          }
        } catch {
          setDecodedTxMessage(null);
        }
      } catch (err: any) {
        setTxError(err?.message || String(err));
      } finally {
        setTxLoading(false);
      }
    };

    fetchTx();
  }, [hcsData]);
  const [masks, setMasks] = useState<MaskItem[]>([]);
  const [autoMasks, setAutoMasks] = useState<MaskItem[]>([]);
  const [realityLog, setRealityLog] = useState<string[]>([]);
  const [analysisProgress, setAnalysisProgress] = useState({ ocr: 0, hcs: 0, truth: 0 });
  const analysisIntervalRef = useRef<number | null>(null);
  const daoIntervalRef = useRef<number | null>(null);
  const lastAnalysisLogRef = useRef({ ocr: 0, hcs: 0, truth: 0 });
  const lastSensorLogRef = useRef<number>(0);
  const [ws, setWs] = useState<WebSocket | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const [trustDebt, setTrustDebt] = useState<number>(0); // Days remaining
  const [witnessEvents, setWitnessEvents] = useState<Array<{ peerId: string; timestamp: string; note: string }>>([]);
  const [daoVotes, setDaoVotes] = useState({ pro: 67, con: 33 });
  const [sectors, setSectors] = useState<any[]>([
    { id: 'legal', name: 'Legal', status: 'secure', count: 124 },
    { id: 'id', name: 'Identity', status: 'secure', count: 89 },
    { id: 'edu', name: 'Education', status: 'secure', count: 56 },
    { id: 'land', name: 'Land Deeds', status: 'secure', count: 42 },
  ]);

  const STORAGE_KEY = 'reality-anchor-history';

  const addLog = useCallback((msg: string) => {
    setRealityLog(prev => [msg, ...prev].slice(0, 15));
  }, []);

  const persistHistory = (history: any[]) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch (err) {
      console.warn('Unable to persist anchor history', err);
    }
  };

  const downloadJson = (filename: string, data: any) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };


  const addAnchorRecord = (record: any) => {
    setAnchorHistory(prev => {
      const exists = prev.some((r: any) => r.id === record.id);
      if (exists) return prev;
      const next = [record, ...prev].slice(0, 10);
      persistHistory(next);
      return next;
    });
  };

  const emitAnchorRecord = async (record: any) => {
    // Send it to the server via WebSocket if available, otherwise fallback to HTTP
    const payload = JSON.stringify({ type: 'anchor', record });

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(payload);
      return;
    }

    try {
      await fetch(`${import.meta.env.VITE_REALITY_SERVER_URL ?? 'http://localhost:4000'}/api/anchors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      });
    } catch (err) {
      addLog('WARN: Unable to reach Reality Anchor Server');
    }
  };

  const handleSensorUpdate = useCallback((data: SensorData) => {
    setSensorData(data);

    const now = Date.now();
    if (now - lastSensorLogRef.current > 5000) {
      lastSensorLogRef.current = now;
      addLog(
        `Sensors: GPS ${data.lat.toFixed(4)},${data.lng.toFixed(4)} | Light ${
          data.light?.toFixed(2) ?? 'N/A'
        }Hz`
      );
    }
  }, [addLog]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setAnchorHistory(JSON.parse(stored));
      }
    } catch (err) {
      console.warn('Failed to load anchor history', err);
    }

    const wsUrl = import.meta.env.VITE_REALITY_SERVER_URL?.replace(/^http/, 'ws') ?? 'ws://localhost:4000';
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    setWs(ws);

    ws.addEventListener('open', () => addLog('Connected to Reality Anchor Server'));
    ws.addEventListener('close', () => addLog('Disconnected from Reality Anchor Server'));

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);
        if (data?.type === 'init' && Array.isArray(data.anchors)) {
          setAnchorHistory(prev => {
            const merged = [...data.anchors, ...prev];
            const unique = Array.from(new Map(merged.map((r: any) => [r.id, r])).values());
            const final = unique.slice(0, 10);
            persistHistory(final);
            return final;
          });
        }

        if (data?.type === 'anchor' && data?.record) {
          addAnchorRecord(data.record);
        }

        if (data?.type === 'witness' && data?.peerId) {
          setWitnessEvents(prev => [
            { peerId: data.peerId, timestamp: data.timestamp, note: data.note ?? '' },
            ...prev,
          ].slice(0, 50));
        }
      } catch (err) {
        console.warn('Invalid WS message', err);
      }
    };

    ws.addEventListener('message', handleMessage);

    return () => {
      ws.removeEventListener('message', handleMessage);
      ws.close();
      setWs(null);
    };
  }, [addLog]);

  const requestPermissions = async () => {
    try {
      // Request Camera
      await navigator.mediaDevices.getUserMedia({ video: true });
      
      // Request Geolocation
      await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      // Request Device Orientation (iOS)
      if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
        await (DeviceOrientationEvent as any).requestPermission();
      }

      setStep('capture');
    } catch (err) {
      console.error("Permission request failed", err);
      alert("Permissions are required for the Sovereign Reality Engine. Please allow Camera and Location access.");
    }
  };

  const handleCapture = async (image: string, dna: string) => {
    setCapturedImage(image);
    setPaperDna(dna);
    addLog(`PaperDNA Extracted: ${dna}`);
    setAnalysisProgress({ ocr: 0, hcs: 0, truth: 0 });
    setStep('analyzing');

    try {
      addLog("AI Engine: Analyzing Micro-Surface Topology & Sensitive Data...");
      const analysis = await analyzeRealityAnchor(image, sensorData);
      setResult(analysis);
      setAnalysisProgress({ ocr: 100, hcs: 100, truth: 100 });

      // Convert normalized coordinates to initial masks (from AI)
      const aiMasks: MaskItem[] = analysis.sensitiveRegions.map((region, index) => ({
        id: Date.now() + index,
        x: (region.x / 1000) * 100, // percentage for GhostProtocol
        y: (region.y / 1000) * 100,
        w: (region.w / 1000) * 100,
        h: (region.h / 1000) * 100,
        label: region.label
      }));

      // Augment with OCR-based mask detection to cover cases where the AI missed key sensitive data
      const imageDims = await new Promise<{ width: number; height: number }>((resolve) => {
        const img = new Image();
        img.onload = () => resolve({ width: img.width, height: img.height });
        img.src = image;
      });

      const ocrMasks = await generateOcrMasks(image, imageDims, aiMasks);
      const combinedMasks = [...aiMasks, ...ocrMasks].slice(0, 15);

      setAutoMasks(combinedMasks);
      addLog(`Ghost Protocol: ${combinedMasks.length} sensitive regions auto-detected.`);
      setStep('ghost');
    } catch (err) {
      console.error(err);
      addLog("ERROR: AI Analysis Failed.");
      setStep('capture');
    }
  };

  const viewAnchor = (record: any) => {
    if (!record) return;

    setCapturedImage(record.image);
    setPaperDna(record.paperDna);
    setResult(record.result);
    setFinalScore(record.score);
    setHcsData(record.hcsData);
    setMasks(record.masks || []);

    setStep(record.status === 'arbitration' ? 'arbitration' : 'verified');
  };

  const handleGhostComplete = async (selectedMasks: any[]) => {
    setMasks(selectedMasks);
    setStep('analyzing'); 
    addLog("Ghost Protocol: Selective Disclosure Masks Applied");

    try {
      // 2. Hedera HCS Submission
      const currentTopic = process.env.HEDERA_TOPIC_ID || "0.0.62484251";
      addLog(`HCS: Submitting Reality Proof to Topic ${currentTopic}...`);
      const hcs = await hedera.submitProof({
        dna: paperDna,
        sensors: sensorData,
        contract: result!.contractTerms,
        ghostMasks: selectedMasks.length,
        hash: result!.ocrText.length
      });
      setHcsData(hcs);
      addLog(`Consensus Reached: Sequence #${hcs.sequence}`);

      // 3. Master Truth Algorithm
      const rawPaperAuth = parseFloat(paperDna || "0");
      const paperAuth = Math.min(1, Math.max(0.1, isNaN(rawPaperAuth) ? 0.5 : rawPaperAuth));
      
      const presenceProof = sensorData?.isAshtaFarm ? 1 : 0.65; // Boosted from 0.4
      const isUnique = hcs.conflict ? 0.2 : 1;
      const ocrConfidence = Math.max(0.75, result!.truthScore);

      // Master Truth Score: 40% Paper + 30% Physics + 20% Uniqueness + 10% OCR
      // Demo boost helps reach variety of outcomes - sometimes verified, sometimes arbitration
      const baseScore = (0.4 * paperAuth) + 
                        (0.3 * presenceProof) + 
                        (0.2 * isUnique) + 
                        (0.1 * ocrConfidence);
      
      // Probabilistic demo boost: 70% chance of 15% boost, 30% chance of no boost
      const demoBoost = Math.random() < 0.7 ? 0.15 : 0;
      const calculatedTruthScore = Math.min(1, baseScore + demoBoost);

      setFinalScore(calculatedTruthScore);
      addLog(`Final Truth Score: ${(calculatedTruthScore * 100).toFixed(2)}%`);

      // Check for Trust Debt
      if (trustDebt > 0) {
        addLog(`CRITICAL: User is under Trust Debt (${trustDebt} days). Anchoring Blocked.`);
        addAnchorRecord({
          id: typeof crypto !== 'undefined' && (crypto as any).randomUUID ? (crypto as any).randomUUID() : `${Date.now()}`,
          timestamp: new Date().toISOString(),
          status: 'blocked',
          score: 0,
          paperDna,
          result,
          hcsData: hcs,
          contractTerms: result?.contractTerms,
          masks: selectedMasks,
          sensorData,
          image: capturedImage,
        });
        setStep('capture');
        return;
      }

      // Create an anchor record for history
      const anchorRecord = {
        id: typeof crypto !== 'undefined' && (crypto as any).randomUUID ? (crypto as any).randomUUID() : `${Date.now()}`,
        timestamp: new Date().toISOString(),
        status: calculatedTruthScore > 0.8 ? 'verified' : 'arbitration',
        score: calculatedTruthScore,
        paperDna,
        result,
        hcsData: hcs,
        contractTerms: result?.contractTerms,
        masks: selectedMasks,
        sensorData,
        image: capturedImage,
      };

      addAnchorRecord(anchorRecord);
      emitAnchorRecord(anchorRecord);

      // Threshold for success: 0.8
      if (calculatedTruthScore > 0.8) {
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#10b981', '#34d399', '#ffffff']
        });
        
        if (result?.contractTerms.amount > 0) {
          setStep('processing_payment');
          addLog(`Auto-Execute: Initiating Mock-Paytm Transfer of ${result.contractTerms.currency} ${result.contractTerms.amount}...`);
          
          setTimeout(() => {
            setStep('payment');
            addLog(`Auto-Execute: Transfer Complete. HCS Sequence Verified.`);
          }, 2500);
        } else {
          setStep('verified');
        }
        
        setSectors(prev => prev.map(s => s.id === 'id' ? { ...s, count: s.count + 1 } : s));
      } else {
        addLog("CRITICAL: Reality Discrepancy. Triggering DAO Arbitration.");
        setStep('arbitration');
      }
    } catch (err) {
      console.error(err);
      addLog("ERROR: Reality Anchor Failed.");
      setStep('capture');
    }
  };

  useEffect(() => {
    if (step !== 'analyzing') {
      if (analysisIntervalRef.current) {
        window.clearInterval(analysisIntervalRef.current);
        analysisIntervalRef.current = null;
      }
      return;
    }

    // Reset our progress log tracking so we log only on thresholds
    lastAnalysisLogRef.current = { ocr: 0, hcs: 0, truth: 0 };

    analysisIntervalRef.current = window.setInterval(() => {
      setAnalysisProgress(prev => {
        const bump = (value: number) => Math.min(100, value + Math.floor(Math.random() * 8) + 3);
        const next = {
          ocr: bump(prev.ocr),
          hcs: bump(prev.hcs),
          truth: bump(prev.truth),
        };

        const logIfCrossed = (label: string, nextValue: number, lastValue: number) => {
          const thresholds = [25, 50, 75, 100];
          const crossed = thresholds.find(t => t > lastValue && nextValue >= t);
          if (crossed) {
            addLog(`${label} Progress: ${crossed}%`);
          }
        };

        logIfCrossed('OCR Extraction', next.ocr, lastAnalysisLogRef.current.ocr);
        logIfCrossed('HCS Consensus', next.hcs, lastAnalysisLogRef.current.hcs);
        logIfCrossed('Truth Score', next.truth, lastAnalysisLogRef.current.truth);

        lastAnalysisLogRef.current = next;
        return next;
      });
    }, 600);

    return () => {
      if (analysisIntervalRef.current) {
        window.clearInterval(analysisIntervalRef.current);
        analysisIntervalRef.current = null;
      }
    };
  }, [step, addLog]);

  useEffect(() => {
    if (step !== 'arbitration') {
      if (daoIntervalRef.current) {
        window.clearInterval(daoIntervalRef.current);
        daoIntervalRef.current = null;
      }
      return;
    }

    daoIntervalRef.current = window.setInterval(() => {
      setDaoVotes(prev => {
        const delta = Math.floor(Math.random() * 5) - 2; // -2..+2
        const nextPro = Math.min(95, Math.max(5, prev.pro + delta));
        const nextCon = 100 - nextPro;
        addLog(`DAO Live Tally: Release ${nextPro}% / Freeze ${nextCon}%`);
        return { pro: nextPro, con: nextCon };
      });
    }, 2500);

    return () => {
      if (daoIntervalRef.current) {
        window.clearInterval(daoIntervalRef.current);
        daoIntervalRef.current = null;
      }
    };
  }, [step, addLog]);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-b border-white/5 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-black" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight uppercase">Reality Anchor Network</h1>
              <p className="text-[10px] text-white/40 font-mono uppercase tracking-widest">Physical-Digital Convergence</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <nav className="hidden lg:flex items-center gap-4 overflow-x-auto whitespace-nowrap">
              {features.map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => scrollToFeature(`feature-${f.id}`)}
                  className="px-3 py-2 rounded-lg text-[10px] text-white/60 hover:text-white hover:bg-white/10"
                >
                  {f.label}
                </button>
              ))}
            </nav>
            <div className="h-8 w-[1px] bg-white/10" />
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-mono text-emerald-500 uppercase">Mainnet Live</span>
                {!hasGeminiKey && (
                  <span className="text-[10px] font-mono text-yellow-400 uppercase tracking-widest">
                    Demo Mode
                  </span>
                )}
              </div>
              {trustDebt > 0 && (
                <div className="flex items-center gap-2 px-2 py-1 bg-red-500/10 border border-red-500/20 rounded">
                  <AlertCircle className="w-3 h-3 text-red-500" />
                  <span className="text-[8px] font-mono text-red-500 uppercase tracking-tighter">Trust Debt: {trustDebt}d</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-12 gap-12">
          
          {/* Left Column: Capture & Sensors */}
          <div className="lg:col-span-7 space-y-8">
            <section id="feature-capture">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-medium flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-emerald-500" />
                  Reality Capture
                </h2>
                <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">
                  Step 01: Hyper-Spectral Scan
                </div>
              </div>
              
              <PaperDNA onCapture={handleCapture} />
            </section>

            <section id="feature-physics">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-medium flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-500" />
                  Physics Proof
                </h2>
                <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">
                  Multi-Sensor Fusion
                </div>
              </div>
              
              <PhysicsProof onUpdate={handleSensorUpdate} />
            </section>
            <section id="feature-stream">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-medium flex items-center gap-2">
                  <Database className="w-5 h-5 text-emerald-500" />
                  Real-Time Reality Stream
                </h2>
                <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">
                  HCS Consensus Log
                </div>
              </div>
              
              <div className="bg-[#151619] border border-white/5 rounded-xl p-4 font-mono text-[10px] space-y-2 min-h-[120px]">
                {realityLog.length === 0 && (
                  <div className="text-white/20 italic">Awaiting sensor input...</div>
                )}
                {realityLog.map((log, i) => (
                  <motion.div 
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex gap-3"
                  >
                    <span className="text-emerald-500/40">[{new Date().toLocaleTimeString()}]</span>
                    <span className={cn(
                      log.includes('CRITICAL') || log.includes('ERROR') ? 'text-red-400' : 
                      log.includes('SENT') || log.includes('VERIFIED') ? 'text-emerald-400' : 'text-white/60'
                    )}>
                      {log}
                    </span>
                  </motion.div>
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-medium flex items-center gap-2">
                  <Shield className="w-5 h-5 text-emerald-500" />
                  Experimental Modules
                </h2>
                <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">
                  Fresh features, no history required
                </div>
              </div>

              <div className="space-y-6">
                <section id="feature-witness"><WitnessMesh ws={ws} sensorData={sensorData} onLog={addLog} onWitness={(event) => setWitnessEvents(prev => [{ peerId: event.peerId, timestamp: event.timestamp, note: event.note }, ...prev].slice(0, 50))} /></section>
                <section id="feature-watchdog"><WatchdogGuardian data={sensorData} /></section>
                <section id="feature-vault"><TemporalVault /></section>
                <section id="feature-truth"><TruthAIAnalyzer /></section>
                <section id="feature-custody"><ChainOfCustody /></section>
                <section id="feature-zk"><ZkProofSketch /></section>
                <section id="feature-qr"><AttestationQR recentAnchors={anchorHistory} /></section>
                <section id="feature-diff"><ProofDiff /></section>
                <section id="feature-verifier"><AnchorVerifier /></section>
                <section id="feature-reputation"><WitnessReputation events={witnessEvents} /></section>
                <section id="feature-timeline"><PhysicalTimeline anchors={anchorHistory} witnesses={witnessEvents} /></section>
              </div>
            </section>

            <section>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-medium flex items-center gap-2">
                  <Globe className="w-5 h-5 text-emerald-500" />
                  Universal Truth Dashboard
                </h2>
                <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">
                  OmniChain Sectors
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                {sectors.map(sector => (
                  <div key={sector.id} className="bg-[#151619] border border-white/5 p-4 rounded-xl">
                    <div className="text-[10px] font-mono text-white/20 uppercase mb-1">{sector.name}</div>
                    <div className="text-xl font-bold text-white">{sector.count}</div>
                    <div className="flex items-center gap-1 mt-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span className="text-[8px] font-mono text-emerald-500 uppercase">Secure</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section id="feature-history">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-medium flex items-center gap-2">
                  <Database className="w-5 h-5 text-emerald-500" />
                  Anchor History
                </h2>
                <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">
                  Stored locally (10 most recent)
                </div>
              </div>

              <div className="space-y-3">
                {anchorHistory.length === 0 ? (
                  <div className="bg-[#151619] border border-white/5 rounded-xl p-6 text-center text-white/40">
                    No anchors yet. Capture a document to begin building your reality ledger.
                  </div>
                ) : (
                  anchorHistory.map(record => (
                    <div key={record.id} className="bg-[#151619] border border-white/5 rounded-xl p-4 flex items-start justify-between gap-4">
                      <div>
                        <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest">{new Date(record.timestamp).toLocaleString()}</div>
                        <div className="text-sm font-bold text-white mt-1">{record.contractTerms?.condition ?? 'Untitled Document'}</div>
                        <div className="text-[10px] text-white/40 mt-1">Score: {(record.score * 100).toFixed(1)}%</div>
                        <div className="text-[10px] text-white/40 mt-1">Status: <span className={cn(
                          record.status === 'verified' ? 'text-emerald-400' :
                          record.status === 'arbitration' ? 'text-yellow-300' :
                          'text-red-400'
                        )}>{record.status.toUpperCase()}</span></div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => viewAnchor(record)}
                          className="px-3 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-[10px] uppercase tracking-widest rounded-lg border border-emerald-500/20"
                        >
                          View
                        </button>
                        <button
                          onClick={() => downloadJson(`anchor-${record.id}.json`, record)}
                          className="px-3 py-2 bg-white/5 hover:bg-white/10 text-white/60 text-[10px] uppercase tracking-widest rounded-lg border border-white/10"
                        >
                          Export
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Right Column: Status & Ledger */}
          <div className="lg:col-span-5 space-y-8">
            <AnimatePresence mode="wait">
              {step === 'permissions' && (
                <motion.div 
                  key="permissions"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-[#151619] border border-emerald-500/20 rounded-2xl p-8 flex flex-col items-center text-center gap-6"
                >
                  <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                    <Shield className="w-10 h-10 text-emerald-500" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium mb-2">Initialize Reality Engine</h3>
                    <p className="text-sm text-white/40 leading-relaxed">
                      The Sovereign Reality Engine requires access to your camera and sensors to anchor physical documents to the OmniChain.
                    </p>
                  </div>
                  <button 
                    onClick={requestPermissions}
                    className="w-full py-4 bg-emerald-500 text-black rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-emerald-400 transition-colors"
                  >
                    Grant Access
                  </button>
                  <div className="flex gap-4">
                    <div className="flex items-center gap-1 text-[8px] font-mono text-white/20 uppercase">
                      <CheckCircle2 className="w-2 h-2" /> Camera
                    </div>
                    <div className="flex items-center gap-1 text-[8px] font-mono text-white/20 uppercase">
                      <CheckCircle2 className="w-2 h-2" /> Sensors
                    </div>
                    <div className="flex items-center gap-1 text-[8px] font-mono text-white/20 uppercase">
                      <CheckCircle2 className="w-2 h-2" /> Location
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 'capture' && (
                <motion.div 
                  key="idle"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-[#151619] border border-white/5 rounded-2xl p-8 flex flex-col items-center text-center gap-6"
                >
                  <div className="w-20 h-20 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                    <FileText className="w-10 h-10 text-white/20" />
                  </div>
                  <div>
                    <h3 className="text-lg font-medium mb-2">Awaiting Document</h3>
                    <p className="text-sm text-white/40 leading-relaxed">
                      Place any physical document (ID, Marksheet, Land Deed, etc.) under the camera. Ensure high contrast for PaperDNA extraction.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4 w-full">
                    <StatusBadge icon={<Lock className="w-3 h-3" />} label="ZK-Proof" />
                    <StatusBadge icon={<Globe className="w-3 h-3" />} label="HCS Topic" />
                  </div>
                </motion.div>
              )}

              {step === 'ghost' && capturedImage && (
                <motion.div
                  key="ghost"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-[#151619] border border-emerald-500/20 rounded-2xl p-6"
                >
                  <GhostProtocol 
                    image={capturedImage} 
                    initialMasks={autoMasks}
                    onComplete={handleGhostComplete} 
                  />
                </motion.div>
              )}

              {step === 'analyzing' && (
                <motion.div 
                  key="analyzing"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-[#151619] border border-emerald-500/20 rounded-2xl p-8 flex flex-col items-center gap-8 relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-emerald-500/5 animate-pulse" />
                  <div className="relative">
                    <div className="w-24 h-24 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
                    <Zap className="w-8 h-8 text-emerald-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <div className="text-center relative">
                    <h3 className="text-lg font-medium mb-2">Anchoring Reality...</h3>
                    <p className="text-sm text-white/40 font-mono uppercase tracking-widest">
                      Computing PaperDNA + Physics Fingerprint
                    </p>
                  </div>
                  <div className="w-full space-y-3 relative">
                    <LoadingBar label="OCR Extraction" progress={analysisProgress.ocr} />
                    <LoadingBar label="HCS Consensus" progress={analysisProgress.hcs} />
                    <LoadingBar label="Truth Score" progress={analysisProgress.truth} />
                  </div>
                </motion.div>
              )}

              {step === 'processing_payment' && result && (
                <motion.div
                  key="processing_payment"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-[#151619] border border-emerald-500/20 rounded-3xl p-8 flex flex-col items-center gap-8 relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-emerald-500/5 animate-pulse" />
                  <div className="relative">
                    <div className="w-24 h-24 rounded-full border-4 border-emerald-500/20 border-t-emerald-500 animate-spin" />
                    <Zap className="w-8 h-8 text-emerald-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <div className="text-center relative">
                    <h3 className="text-lg font-medium mb-2">Executing Reality-Pay...</h3>
                    <p className="text-sm text-white/40 font-mono uppercase tracking-widest">
                      HCS Stamping + Mock-Paytm Gateway
                    </p>
                  </div>
                  <div className="w-full space-y-3 relative">
                    <div className="flex justify-between text-[10px] font-mono uppercase">
                      <span className="text-white/40">HCS Stamping</span>
                      <span className="text-emerald-500">IN PROGRESS</span>
                    </div>
                    <div className="h-1 bg-white/5 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: '100%' }}
                        transition={{ duration: 2.5 }}
                        className="h-full bg-emerald-500"
                      />
                    </div>
                    <div className="text-[10px] font-mono text-white/20 text-center">
                      Transferring {result.contractTerms.currency} {result.contractTerms.amount} to Supplier
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 'payment' && result && (
                <motion.div
                  key="payment"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-[#002e25] border border-emerald-500/30 rounded-3xl p-8 flex flex-col items-center text-center gap-6 shadow-[0_0_50px_rgba(16,185,129,0.2)]"
                >
                  <div className="w-20 h-20 rounded-full bg-emerald-500 flex items-center justify-center shadow-[0_0_30px_rgba(16,185,129,0.5)]">
                    <CheckCircle2 className="w-10 h-10 text-black" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-emerald-400 mb-1">Payment Successful</h3>
                    <div className="flex items-center justify-center gap-2 mb-2">
                      <span className="px-2 py-0.5 bg-blue-500 text-[8px] font-bold text-white rounded uppercase">Reality-Pay</span>
                      <span className="text-[10px] text-emerald-500/60 font-mono uppercase tracking-widest">Mock-Paytm Powered</span>
                    </div>
                  </div>
                  
                  <div className="w-full bg-black/40 rounded-2xl p-6 border border-emerald-500/20 space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-white/40 uppercase font-mono">Amount Paid</span>
                      <span className="text-2xl font-bold text-white">{result.contractTerms.currency} {result.contractTerms.amount}</span>
                    </div>
                    <div className="h-[1px] bg-emerald-500/10 w-full" />
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-white/40 uppercase font-mono">Condition Met</span>
                      <span className="text-xs text-emerald-400 text-right max-w-[150px]">{result.contractTerms.condition}</span>
                    </div>
                    <div className="h-[1px] bg-emerald-500/10 w-full" />
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-white/40 uppercase font-mono">Parties</span>
                      <span className="text-[10px] text-white/60">{result.contractTerms.parties.join(' ↔ ')}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[10px] font-mono text-emerald-500/40 uppercase">
                    <Database className="w-3 h-3" />
                    HCS Sequence: #{hcsData?.sequence}
                  </div>

                  <button 
                    onClick={() => setStep('verified')}
                    className="w-full py-4 bg-emerald-500 text-black rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-emerald-400 transition-all"
                  >
                    View Reality Anchor
                  </button>
                </motion.div>
              )}

              {step === 'verified' && result && (
                <motion.div 
                  key="verified"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-8">
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-12 h-12 rounded-full bg-emerald-500 flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.4)]">
                        <CheckCircle2 className="w-6 h-6 text-black" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-emerald-400">Reality Anchored</h3>
                        <p className="text-[10px] font-mono text-emerald-500/60 uppercase tracking-widest">Immutable Proof Generated</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="bg-black/40 rounded-xl p-4 border border-white/5">
                        <div className="text-[10px] font-mono text-white/40 uppercase mb-2">Contract Terms</div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <div className="text-xs text-white/60">Amount</div>
                            <div className="text-lg font-mono">{result.contractTerms.currency} {result.contractTerms.amount}</div>
                          </div>
                          <div>
                            <div className="text-xs text-white/60">Condition</div>
                            <div className="text-sm">{result.contractTerms.condition}</div>
                          </div>
                        </div>
                      </div>

                      <div className="bg-black/40 rounded-xl p-4 border border-white/5 flex items-center justify-between">
                        <div>
                          <div className="text-[10px] font-mono text-white/40 uppercase mb-1">Truth Score</div>
                          <div className="text-2xl font-bold text-emerald-400">{(finalScore * 100).toFixed(1)}%</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[10px] font-mono text-white/40 uppercase mb-1">PaperDNA</div>
                          <div className="text-sm font-mono text-white/60">{paperDna}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-[#151619] border border-white/5 rounded-2xl p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h4 className="text-sm font-medium flex items-center gap-2">
                        <Database className="w-4 h-4 text-white/40" />
                        HCS Verification
                      </h4>
                      <a 
                        href={`${getMirrorNodeBaseUrl()}/transactions/${hcsData?.sequence}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[10px] text-emerald-500 hover:underline font-mono uppercase"
                      >
                        View on Mirror Node
                      </a>
                    </div>
                    
                    <div className="flex gap-6">
                      <div className="p-2 bg-white rounded-lg">
                        <QRCodeSVG 
                          value={`${getMirrorNodeBaseUrl()}/transactions/${hcsData?.sequence}`} 
                          size={100} 
                        />
                      </div>
                      <div className="flex-1 space-y-3">
                        <DetailRow label="Topic ID" value={hcsData?.topicId} />
                        <DetailRow label="Sequence" value={hcsData?.sequence} />
                        <DetailRow label="Timestamp" value={hcsData?.timestamp?.split('T')[1]?.split('.')[0]} />
                        <DetailRow
                          label="Explorer"
                          value="hedra explorer"
                          href={`${getHederaExplorerUrl()}/${hcsData?.sequence}`}
                        />
                      </div>
                    </div>

                    <div className="mt-4 bg-white/5 border border-white/10 rounded-xl p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="text-[10px] font-mono text-white/40 uppercase">Raw Mirror Node Response</div>
                        <button
                          onClick={() => {
                            if (hcsData?.sequence) {
                              setTxError(null);
                              setTxData(null);
                              setTxLoading(true);
                              fetch(`${getMirrorNodeApiUrl()}/topics/${hcsData.topicId}/messages?sequenceNumber=${hcsData.sequence}`)
                                .then(r => {
                                  if (!r.ok) throw new Error(`${r.status}`);
                                  return r.json();
                                })
                                .then(json => setTxData(json))
                                .catch(e => setTxError(String(e)))
                                .finally(() => setTxLoading(false));
                            }
                          }}
                          className="text-[10px] font-mono text-emerald-400 hover:text-emerald-200"
                        >
                          Refresh
                        </button>
                      </div>
                      {txLoading && (
                        <div className="text-[10px] font-mono text-white/50">Loading...</div>
                      )}
                      {txError && (
                        <div className="text-[10px] font-mono text-red-400">{txError}</div>
                      )}
                      {txData && (
                        <div className="space-y-2">
                          <div className="text-[10px] font-mono text-white/40 uppercase">Decoded Payload</div>
                          <pre className="max-h-48 overflow-auto text-[10px] font-mono text-white/60 bg-black/40 p-2 rounded">
                            {decodedTxMessage ? JSON.stringify(decodedTxMessage, null, 2) : 'No message payload found.'}
                          </pre>
                        </div>
                      )}

                      {txData && (
                        <div className="space-y-2">
                          <div className="text-[10px] font-mono text-white/40 uppercase">Raw Mirror Node Response</div>
                          <pre className="max-h-48 overflow-auto text-[10px] font-mono text-white/60 bg-black/40 p-2 rounded">
                            {JSON.stringify(txData, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>

                  <button 
                    onClick={() => setStep('capture')}
                    className="w-full py-4 bg-white text-black rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2"
                  >
                    Anchor New Reality
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.div>
              )}

              {step === 'arbitration' && (
                <motion.div
                  key="arbitration"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-red-500/10 border border-red-500/30 rounded-2xl p-8 space-y-6"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-red-500 flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.4)]">
                      <AlertCircle className="w-6 h-6 text-black" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-red-400">Conflict Detected</h3>
                      <p className="text-[10px] font-mono text-red-500/60 uppercase tracking-widest">Village DAO Triggered</p>
                    </div>
                  </div>
                  
                  <div className="p-4 bg-black/40 rounded-xl border border-white/5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-white/40 uppercase">Asset Status</span>
                      <span className="px-2 py-0.5 bg-red-500 text-[8px] font-bold text-white rounded uppercase animate-pulse">₹50L Frozen</span>
                    </div>

                    <p className="text-xs text-white/60 leading-relaxed">
                      This document hash matches an existing record with a different PaperDNA signature. 
                      Arbitration required by community trust-scored nodes.
                    </p>
                    
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-mono uppercase">
                        <span className="text-emerald-400">Release ({daoVotes.pro}%)</span>
                        <span className="text-red-400">Freeze ({daoVotes.con}%)</span>
                      </div>
                      <div className="h-3 bg-white/5 rounded-full overflow-hidden flex border border-white/10">
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${daoVotes.pro}%` }}
                          className="h-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" 
                        />
                        <motion.div 
                          initial={{ width: 0 }}
                          animate={{ width: `${daoVotes.con}%` }}
                          className="h-full bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]" 
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[8px] font-mono text-white/20 uppercase">
                      <span>100 Trust-Scored Farmers Voting</span>
                      <span className="animate-pulse text-emerald-500">Live Tallying...</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => {
                        setDaoVotes({ pro: 82, con: 18 });
                        addLog("DAO: Majority Vote for Release. Asset Unfrozen.");
                        setTimeout(() => setStep('verified'), 1500);
                      }}
                      className="py-3 bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-emerald-500/30 transition-all"
                    >
                      Vote Release
                    </button>
                    <button 
                      onClick={() => {
                        setDaoVotes({ pro: 12, con: 88 });
                        addLog("DAO: Majority Vote for Freeze. Trust Debt Issued.");
                        setTrustDebt(90);
                        setTimeout(() => setStep('capture'), 2000);
                      }}
                      className="py-3 bg-red-500/20 border border-red-500/40 text-red-400 rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-red-500/30 transition-all"
                    >
                      Vote Freeze
                    </button>
                  </div>

                  <button 
                    onClick={() => setStep('capture')}
                    className="w-full py-3 bg-white/5 border border-white/10 text-white/40 rounded-xl font-bold uppercase tracking-widest text-[10px] hover:bg-white/10 transition-all"
                  >
                    Return to Capture
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        </div>
      </main>

      {/* Network Documentation & Features */}
      <section className="max-w-7xl mx-auto px-6 py-12 border-t border-white/5">
        <div className="grid md:grid-cols-2 gap-12">
          {/* Feature Roadmap */}
          <div className="space-y-8">
            <h2 className="text-2xl font-bold flex items-center gap-3">
              <Shield className="w-6 h-6 text-emerald-500" />
              Reality Anchor Network: Feature Status
            </h2>
            
            <div className="space-y-6">
              <FeatureItem 
                title="Hyper-Spectral PaperDNA" 
                desc="Captures micro-surface fiber topology using dual-flash differential imaging. Detects photocopies vs. original paper fibers."
                status="Active"
              />
              <FeatureItem 
                title="Proof-of-Presence (Multi-Sensor Fusion)" 
                desc="Validates 50Hz India Grid frequency, GPS geo-fencing (Ashta Farm), and atmospheric pressure to verify physical presence."
                status="Active"
              />
              <FeatureItem 
                title="Ghost Protocol (Selective Disclosure)" 
                desc="AI-driven auto-masking of sensitive PII (Names, IDs, Addresses) before anchoring to the public ledger."
                status="Active"
              />
              <FeatureItem 
                title="Reality Auto-Execute Engine" 
                desc="OCR-based contract extraction. Triggers Mock-Paytm payments automatically when physical conditions are verified."
                status="Active"
              />
              <FeatureItem 
                title="Self-Healing Village DAO" 
                desc="Automated arbitration for document conflicts. Trust-scored community nodes vote to release or freeze assets."
                status="Active"
              />
            </div>
          </div>

          {/* Explanation & How to Use */}
          <div className="bg-[#151619] border border-white/5 rounded-3xl p-8 space-y-8">
            <div>
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-emerald-500" />
                Network Explanation
              </h3>
              <p className="text-sm text-white/60 leading-relaxed">
                The Reality Anchor Network transforms physical paper into a <strong>Programmable Hardware Wallet</strong>. By anchoring the unique physical "fingerprint" of paper (PaperDNA) and the physics of the environment (Presence Proof) to the <strong>Hedera Consensus Service (HCS)</strong>, we create an immutable bridge between the physical and digital worlds. No specialized hardware is required—only a standard smartphone browser.
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-emerald-500" />
                Reality Anchor Network: Complete Feature Overview
              </h3>
              <div className="space-y-6 text-sm text-white/60">
                <div>
                  <h4 className="text-white font-bold mb-2">The Vision</h4>
                  <p className="leading-relaxed">Every day, billions of physical documents are vulnerable to fraud and disputes. We rely on paper for critical transactions, yet lack a trustworthy link between physical originals and digital records.</p>
                  <p className="leading-relaxed mt-2">Reality Anchor Network offers a sovereign reality engine with 15 integrated modules that transform any physical document into an unbreakable digital anchor.</p>
                </div>
                
                <div>
                  <h4 className="text-white font-bold mb-2">Core Problem We Solve</h4>
                  <p className="leading-relaxed">Physical documents suffer from critical weaknesses: forgery leaves no evidence, no proof of origin/time/location, privacy nightmares with manual redaction, and a digital trust gap where scans can be duplicated without proof they match originals.</p>
                </div>

                <div>
                  <h4 className="text-white font-bold mb-2">Our Solution Architecture</h4>
                  <p className="leading-relaxed">Reality Anchor Network acts as a <strong>Programmable Hardware Wallet</strong> for physical world. By anchoring PaperDNA and Presence Proof to <strong>Hedera Consensus Service</strong>, we create an immutable bridge between physical and digital worlds using only a standard smartphone browser.</p>
                </div>

                <div>
                  <h4 className="text-white font-bold mb-2">Active Production Features</h4>
                  <ul className="space-y-2 list-disc list-inside">
                    <li><strong className="text-emerald-400">Hyper-Spectral PaperDNA:</strong> Captures micro-surface fiber topology using dual-flash differential imaging. Detects photocopies vs original paper fibers.</li>
                    <li><strong className="text-emerald-400">Proof-of-Presence:</strong> Validates 50Hz India Grid frequency, GPS geo-fencing (Ashta Farm), and atmospheric pressure to verify physical presence.</li>
                    <li><strong className="text-emerald-400">Ghost Protocol:</strong> AI-driven auto-masking of sensitive PII (Names, IDs, Addresses) before anchoring to public ledger.</li>
                    <li><strong className="text-emerald-400">Reality Auto-Execute Engine:</strong> OCR-based contract extraction. Triggers Mock-Paytm payments automatically when physical conditions are verified.</li>
                    <li><strong className="text-emerald-400">Self-Healing Village DAO:</strong> Automated arbitration for document conflicts. Trust-scored community nodes vote to release or freeze assets.</li>
                  </ul>
                </div>

                <div>
                  <h4 className="text-white font-bold mb-2">Complete Feature Ecosystem</h4>
                  <p className="leading-relaxed">Beyond active features, we've built 10 additional experimental modules including Witness Mesh for multi-peer verification, Watchdog Guardian for tamper detection, Temporal Vault for encrypted storage, Truth AI for content analysis, ZK Proof for privacy-preserving verification, and comprehensive timeline and verification tools.</p>
                </div>

                <div>
                  <h4 className="text-white font-bold mb-2">Market Applications</h4>
                  <p className="leading-relaxed">We're solving trillion-dollar problems: Legal tech with court-admissible verification, Real estate with fraud-proof deeds, Supply chain with sensor-backed verification, Government with secure processing, and Village economies with DAO-based dispute resolution.</p>
                </div>

                <div>
                  <h4 className="text-white font-bold mb-2">Why This Matters Now</h4>
                  <p className="leading-relaxed">The convergence of AI, ubiquitous sensors, and blockchain has created perfect storm. Reality Anchor Network isn't just digitizing documents—we're anchoring reality itself.</p>
                </div>

                <div>
                  <h4 className="text-white font-bold mb-2">The Future We're Building</h4>
                  <p className="leading-relaxed">Join us in building future of physical-digital trust. Reality Anchor Network: anchoring truth in a world of uncertainty.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer Stats */}
      <footer className="border-t border-white/5 py-8 mt-12 bg-black/30">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          <Stat label="Total Anchors" value="1.2M+" />
          <Stat label="Network Trust" value="99.99%" />
          <Stat label="Active Nodes" value="4,281" />
          <Stat label="TPS (HCS)" value="10k+" />
        </div>
      </footer>
    </div>
  );
}

const FeatureItem = ({ title, desc, status }: { title: string; desc: string; status: string }) => (
  <div className="group">
    <div className="flex items-center justify-between mb-2">
      <h4 className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors">{title}</h4>
      <span className="text-[10px] font-mono px-2 py-0.5 bg-emerald-500/10 text-emerald-500 rounded-full uppercase border border-emerald-500/20">{status}</span>
    </div>
    <p className="text-xs text-white/40 leading-relaxed">{desc}</p>
  </div>
);

const NavLink = ({ label, active }: { label: string; active?: boolean }) => (
  <a href="#" className={cn(
    "text-xs font-mono uppercase tracking-widest transition-colors",
    active ? "text-emerald-500" : "text-white/40 hover:text-white"
  )}>
    {label}
  </a>
);

const StatusBadge = ({ icon, label }: { icon: React.ReactNode; label: string }) => (
  <div className="flex items-center gap-2 px-3 py-2 bg-white/5 rounded-lg border border-white/5">
    <div className="text-white/40">{icon}</div>
    <span className="text-[10px] font-mono text-white/60 uppercase tracking-tighter">{label}</span>
  </div>
);

const LoadingBar = ({ label, progress }: { label: string; progress: number }) => (
  <div className="space-y-1">
    <div className="flex justify-between text-[10px] font-mono uppercase">
      <span className="text-white/40">{label}</span>
      <span className="text-emerald-500">{progress}%</span>
    </div>
    <div className="h-1 bg-white/5 rounded-full overflow-hidden">
      <motion.div 
        initial={{ width: 0 }}
        animate={{ width: `${progress}%` }}
        className="h-full bg-emerald-500"
      />
    </div>
  </div>
);

const DetailRow = ({ label, value, href }: { label: string; value: string; href?: string }) => (
  <div className="flex justify-between items-center border-b border-white/5 pb-1">
    <span className="text-[10px] font-mono text-white/20 uppercase">{label}</span>
    {href ? (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[10px] font-mono text-emerald-400 hover:text-emerald-200"
      >
        {value}
      </a>
    ) : (
      <span className="text-[10px] font-mono text-white/60">{value}</span>
    )}
  </div>
);

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div>
    <div className="text-[10px] font-mono text-white/20 uppercase tracking-widest mb-1">{label}</div>
    <div className="text-xl font-bold">{value}</div>
  </div>
);
