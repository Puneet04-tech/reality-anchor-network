import React, { useRef, useState, useEffect } from 'react';
import { Camera, Zap, ShieldCheck, AlertTriangle } from 'lucide-react';
import { motion } from 'motion/react';

interface PaperDNAProps {
  onCapture: (image: string, dna: string) => void;
}

export const PaperDNA: React.FC<PaperDNAProps> = ({ onCapture }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isFlashOn, setIsFlashOn] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [dnaScore, setDnaScore] = useState<number | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [autoCapture, setAutoCapture] = useState(false);
  const [steadyTime, setSteadyTime] = useState(0);

  const [captures, setCaptures] = useState<Array<{ id: string; timestamp: string; score: number; image: string }>>([]);
  const [sensitivity, setSensitivity] = useState(15);

  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const setupCamera = async () => {
    setError(null);
    setCameraReady(false);
    try {
      const newStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } 
      });
      setStream(newStream);
      if (videoRef.current) {
        videoRef.current.srcObject = newStream;

        // Ensure the video can autoplay (most browsers require it to be muted)
        videoRef.current.muted = true;

        // Wait for metadata so we can mark the camera as ready
        await new Promise<void>((resolve) => {
          const onLoaded = () => {
            videoRef.current?.play().catch(() => {});
            setCameraReady(true);
            resolve();
          };

          videoRef.current?.addEventListener('loadedmetadata', onLoaded, { once: true });

          // Fallback if loadedmetadata doesn't fire quickly
          setTimeout(() => {
            if (!cameraReady) {
              videoRef.current?.play().catch(() => {});
              setCameraReady(true);
              resolve();
            }
          }, 1000);
        });
      }
    } catch (err) {
      console.error("Camera access denied", err);
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({ video: true });
        setStream(fallbackStream);
        if (videoRef.current) videoRef.current.srcObject = fallbackStream;
      } catch (fallbackErr) {
        console.error("All camera access denied", fallbackErr);
        setError("Camera access denied. Please check your browser permissions and ensure you are using HTTPS.");
      }
    }
  };

  useEffect(() => {
    setupCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    if (!autoCapture) return;

    const handleMotion = (e: DeviceMotionEvent) => {
      const accel = e.accelerationIncludingGravity;
      if (!accel) return;
      const magnitude = Math.sqrt((accel.x || 0) ** 2 + (accel.y || 0) ** 2 + (accel.z || 0) ** 2);

      // If device stays nearly still for a while, auto-capture
      if (magnitude < 0.15) {
        setSteadyTime(prev => prev + 100);
      } else {
        setSteadyTime(0);
      }
    };

    window.addEventListener('devicemotion', handleMotion);

    // If still for 1.2 seconds, trigger capture
    const interval = window.setInterval(() => {
      if (steadyTime > 1200 && cameraReady && !capturing) {
        captureSequence();
        setSteadyTime(0);
      }
    }, 200);

    return () => {
      window.removeEventListener('devicemotion', handleMotion);
      window.clearInterval(interval);
    };
  }, [autoCapture, steadyTime, cameraReady, capturing]);

  const captureSequence = async () => {
    setCapturing(true);
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Ensure canvas matches the actual camera resolution to keep PaperDNA stable
    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;
    canvas.width = width;
    canvas.height = height;

    // Capture Frame 1 (Ambient)
    ctx.drawImage(video, 0, 0, width, height);
    const ambientData = ctx.getImageData(0, 0, width, height);

    // Capture Frame 2 (Flash/Angle 1)
    setIsFlashOn(true);
    await new Promise(r => setTimeout(r, 200));
    ctx.drawImage(video, 0, 0, width, height);
    const flash1Data = ctx.getImageData(0, 0, width, height);
    
    // Capture Frame 3 (Angle 2 - Simulated by slight offset or wait)
    await new Promise(r => setTimeout(r, 100));
    ctx.drawImage(video, 2, 2, width, height); // Slight shift for "angle"
    const flash2Data = ctx.getImageData(0, 0, width, height);
    setIsFlashOn(false);

    // Compute Hyper-Spectral Fiber Topology (PaperDNA)
    let diff = 0;
    const size = ambientData.data.length;
    let varianceSum = 0;

    // We compare ambient vs flash1 vs flash2 to find micro-shadows cast by paper fibers
    for (let i = 0; i < size; i += 4) {
      const amb = (ambientData.data[i] + ambientData.data[i+1] + ambientData.data[i+2]) / 3;
      const f1 = (flash1Data.data[i] + flash1Data.data[i+1] + flash1Data.data[i+2]) / 3;
      const f2 = (flash2Data.data[i] + flash2Data.data[i+1] + flash2Data.data[i+2]) / 3;

      // Fiber DNA: High-frequency variance between angles + ambient normalization
      const fiberSignal = Math.abs(f1 - f2) * 5 + Math.abs(f1 - amb) * 2;
      varianceSum += Math.abs(fiberSignal - 10);

      // Only count significant micro-topography signals (user-adjustable)
      if (fiberSignal > sensitivity) {
        diff += fiberSignal;
      }
    }

    // Normalize score based on resolution and expected fiber density
    const score = Math.min(1, diff / (canvas.width * canvas.height * 120));
    setDnaScore(score);
    
    const base64 = canvas.toDataURL('image/png');
    setPreview(base64);
    const timestamp = new Date().toISOString();
    const captureId = `${Date.now()}`;
    setCaptures(prev => [{ id: captureId, timestamp, score, image: base64 }, ...prev].slice(0, 8));
    onCapture(base64, score.toFixed(6));
    setCapturing(false);
  };

  return (
    <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden border border-white/10 shadow-2xl">
      {error ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-black/80 backdrop-blur-sm">
          <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
          <h3 className="text-lg font-bold text-white mb-2">Camera Access Required</h3>
          <p className="text-sm text-white/60 mb-6 max-w-xs">{error}</p>
          <button 
            onClick={setupCamera}
            className="px-6 py-2 bg-emerald-500 text-black rounded-lg font-bold uppercase tracking-widest text-xs hover:bg-emerald-400 transition-colors"
          >
            Retry Camera Access
          </button>
        </div>
      ) : (
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          className="w-full h-full object-cover opacity-80"
        />
      )}
      
      <canvas ref={canvasRef} width={640} height={480} className="hidden" />

      {/* Overlay UI */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4">
        <div className="flex justify-between items-start">
          <div className="bg-black/60 backdrop-blur-md px-3 py-1 rounded-full border border-white/20 flex items-center gap-2">
            <Zap className={`w-4 h-4 ${isFlashOn ? 'text-yellow-400 fill-yellow-400' : 'text-white/40'}`} />
            <span className="text-[10px] font-mono uppercase tracking-widest text-white">
              {isFlashOn ? 'Flash Active' : 'Ambient Mode'}
            </span>
            <span className="h-2 w-2 rounded-full mt-0.5" style={{ backgroundColor: cameraReady ? '#10b981' : '#f59e0b' }} />
            <span className="text-[10px] font-mono uppercase tracking-widest text-white/60">
              {cameraReady ? 'Ready' : 'Initializing'}
            </span>
          </div>
          
          {dnaScore !== null && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-emerald-500/20 backdrop-blur-md px-3 py-1 rounded-full border border-emerald-500/50 flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                DNA: {dnaScore.toFixed(4)}
              </span>
            </motion.div>
          )}
        </div>

<div className="flex justify-between items-end pb-4 pointer-events-auto">
        <div className="flex flex-col gap-2">
          <button 
            onClick={captureSequence}
            disabled={capturing || !cameraReady}
            className="group relative flex items-center justify-center w-16 h-16 rounded-full bg-white/10 border border-white/20 hover:bg-white/20 transition-all active:scale-95 disabled:opacity-50"
          >
            <div className="absolute inset-0 rounded-full border-2 border-white/40 group-hover:scale-110 transition-transform" />
            <Camera className="w-8 h-8 text-white" />
          </button>
<div className="flex items-center gap-2">
          <label className="text-[10px] font-mono text-white/40">Sensitivity</label>
          <input
            type="range"
            min={5}
            max={40}
            value={sensitivity}
            onChange={(e) => setSensitivity(Number(e.target.value))}
            className="w-32"
          />
          <span className="text-[10px] font-mono text-white/50">{sensitivity}</span>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-[10px] font-mono text-white/40">Grid</label>
          <input
            type="checkbox"
            checked={showGrid}
            onChange={() => setShowGrid(prev => !prev)}
            className="accent-emerald-400"
          />
          <label className="text-[10px] font-mono text-white/40">Auto</label>
          <input
            type="checkbox"
            checked={autoCapture}
            onChange={() => setAutoCapture(prev => !prev)}
            className="accent-emerald-400"
          />
          <span className="text-[10px] font-mono text-white/50">{autoCapture ? 'Ready' : 'Disabled'}</span>
        </div>
        </div>

        {preview && (
          <div className="relative w-28 h-20 rounded-lg overflow-hidden border border-white/20 bg-black/50">
            <img src={preview} alt="capture preview" className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-[10px] font-mono text-white/60">Score: {dnaScore?.toFixed(3)}</div>
          </div>
        )}
      </div>

      {captures.length > 0 && (
        <div className="mt-4">
          <div className="text-[10px] font-mono text-white/40 mb-2">Recent Captures</div>
          <div className="grid grid-cols-3 gap-2">
            {captures.map(c => (
              <button
                key={c.id}
                onClick={() => {
                  setPreview(c.image);
                  setDnaScore(c.score);
                }}
                className="aspect-video rounded-lg overflow-hidden border border-white/10"
              >
                <img src={c.image} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
          </div>
        )}
      </div>

      {/* Scanner Line */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div 
          animate={{ top: ['0%', '100%', '0%'] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
          className="absolute left-0 right-0 h-[2px] bg-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.5)]"
        />
      </div>
    </div>
  );
};
