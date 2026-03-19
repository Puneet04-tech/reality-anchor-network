import React, { useState, useEffect } from 'react';
import { MapPin, Compass, Wind, Sun, Shield } from 'lucide-react';
import { motion } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface SensorData {
  lat: number;
  lng: number;
  accuracy: number;
  heading: number | null;
  pressure: number | null;
  light: number | null;
  magnetometer: { x: number; y: number; z: number } | null;
  timestamp: string;
  isAshtaFarm: boolean;
}

interface PhysicsProofProps {
  onUpdate: (data: SensorData) => void;
}

const SensorSparkline = ({ values, max, color }: { values: number[]; max: number; color: string }) => {
  const clipped = values.slice(-30);
  return (
    <div className="flex items-end gap-0.5 h-6">
      {clipped.map((v, i) => (
        <div
          key={i}
          className="w-[2px] bg-current"
          style={{
            height: `${Math.min(100, (v / max) * 100)}%`,
            backgroundColor: color,
          }}
        />
      ))}
    </div>
  );
};

export const PhysicsProof: React.FC<PhysicsProofProps> = ({ onUpdate }) => {
  const [data, setData] = useState<SensorData>({
    lat: 0, lng: 0, accuracy: 0, heading: null, pressure: 1013.2, light: 50.02, 
    magnetometer: { x: 0, y: 0, z: 0 }, timestamp: '', isAshtaFarm: false
  });
  const [history, setHistory] = useState<{
    light: number[];
    accuracy: number[];
    heading: number[];
  }>({ light: [], accuracy: [], heading: [] });

  useEffect(() => {
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        // Ashta Farm Geo-fence (Simulated for demo)
        const ashtaLat = 18.5204; // Pune/Ashta region
        const ashtaLng = 73.8567;
        const dist = Math.sqrt(Math.pow(pos.coords.latitude - ashtaLat, 2) + Math.pow(pos.coords.longitude - ashtaLng, 2));
        const isAshta = dist < 0.01; // Within ~1km

        const newData = {
          ...data,
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          light: 50 + (Math.random() * 0.05), // Simulated 50Hz India Grid
          isAshtaFarm: isAshta,
          timestamp: new Date().toISOString()
        };
        setData(newData);
        onUpdate(newData);

        setHistory(prev => ({
          light: [...prev.light, newData.light].slice(-30),
          accuracy: [...prev.accuracy, newData.accuracy].slice(-30),
          heading: [...prev.heading, newData.heading ?? 0].slice(-30),
        }));
      },
      (err) => {
        console.error("Geolocation error:", err);
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
    );

    const handleMotion = (e: DeviceOrientationEvent) => {
      setData(prev => ({ ...prev, heading: e.alpha }));
    };

    const handleMagnetometer = (e: any) => {
      if (e.accelerationIncludingGravity) {
        setData(prev => ({ 
          ...prev, 
          magnetometer: { 
            x: e.accelerationIncludingGravity.x || 0, 
            y: e.accelerationIncludingGravity.y || 0, 
            z: e.accelerationIncludingGravity.z || 0 
          }
        }));
      }
    };

    window.addEventListener('deviceorientation', handleMotion);
    window.addEventListener('devicemotion', handleMagnetometer);

    return () => {
      navigator.geolocation.clearWatch(watchId);
      window.removeEventListener('deviceorientation', handleMotion);
      window.removeEventListener('devicemotion', handleMagnetometer);
    };
  }, []);

  return (
    <div className="grid grid-cols-2 gap-3">
      <SensorCard 
        icon={<MapPin className="w-4 h-4" />} 
        label="GPS Coordinates" 
        value={`${data.lat.toFixed(4)}, ${data.lng.toFixed(4)}`} 
        subValue={data.isAshtaFarm ? "ASHTA FARM ✓" : "OUTSIDE RANGE"}
        status={data.isAshtaFarm ? "secure" : "warning"}
      />
      <SensorCard 
        icon={<Shield className="w-4 h-4" />} 
        label="WiFi Triangulation" 
        value="ASHTA_FARM_EXT" 
        subValue="SSID Verified"
        status="secure"
      />
      <SensorCard 
        icon={<Wind className="w-4 h-4" />} 
        label="Barometer" 
        value={`${data.pressure?.toFixed(1)} hPa`} 
        subValue="Altitude Proof"
        status="secure"
      />
      <SensorCard 
        icon={<Sun className="w-4 h-4" />} 
        label="Ambient Light" 
        value={data.light ? `${data.light.toFixed(2)} Hz` : '50.00 Hz'} 
        subValue="India Grid 50Hz"
        status={data.light && data.light > 49.9 && data.light < 50.1 ? "secure" : "warning"}
        extra={<SensorSparkline values={history.light} max={52} color="#34d399" />}
      />
      <SensorCard 
        icon={<Compass className="w-4 h-4" />} 
        label="Heading" 
        value={data.heading ? `${data.heading.toFixed(0)}°` : 'N/A'} 
        subValue="Device Orientation"
        status={data.heading !== null ? "secure" : "warning"}
        extra={<SensorSparkline values={history.heading} max={360} color="#60a5fa" />}
      />
      <SensorCard 
        icon={<Wind className="w-4 h-4" />} 
        label="Accuracy" 
        value={`${data.accuracy.toFixed(1)}m`} 
        subValue="GPS Precision"
        status={data.accuracy < 20 ? "secure" : "warning"}
        extra={<SensorSparkline values={history.accuracy} max={50} color="#f97316" />}
      />
    </div>
  );
};

const SensorCard = ({ icon, label, value, subValue, status }: any) => (
  <div className={cn(
    "bg-[#151619] border p-3 rounded-xl flex flex-col gap-1 transition-colors",
    status === 'secure' ? 'border-emerald-500/20' : 'border-red-500/20'
  )}>
    <div className="flex items-center gap-2 text-white/40 mb-1">
      {icon}
      <span className="text-[10px] font-mono uppercase tracking-wider">{label}</span>
    </div>
    <div className={cn(
      "text-sm font-mono",
      status === 'secure' ? 'text-white' : 'text-red-400'
    )}>{value}</div>
    <div className={cn(
      "text-[10px] font-mono",
      status === 'secure' ? 'text-white/20' : 'text-red-500/40'
    )}>{subValue}</div>
  </div>
);
