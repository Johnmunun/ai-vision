"use client";

import type { BodyMeasurements } from "@/types";

interface HUDProps {
  title: string;
  status: string;
  statusColor?: string;
  children?: React.ReactNode;
}

export function HUD({ title, status, statusColor = "text-neon-green", children }: HUDProps) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4">
      <div className="flex items-start justify-between">
        <div className="hud-panel">
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-neon-green/60">
            AI-VISION
          </div>
          <div className="font-mono text-lg font-bold tracking-wider text-neon-green">
            {title}
          </div>
        </div>
        <div className="hud-panel text-right">
          <div className={`font-mono text-sm ${statusColor}`}>{status}</div>
        </div>
      </div>
      {children}
    </div>
  );
}

interface MeasurementsHUDProps {
  measurements: BodyMeasurements;
  visible: boolean;
}

const LABELS: Record<string, string> = {
  height: "Taille",
  shoulderWidth: "Épaules",
  chest: "Poitrine",
  waist: "Taille",
  hips: "Hanches",
  inseam: "Entrejambe",
  armLength: "Bras",
  neck: "Cou",
};

export function MeasurementsHUD({ measurements, visible }: MeasurementsHUDProps) {
  if (!visible) return null;

  return (
    <div className="pointer-events-none absolute right-4 top-1/2 z-10 -translate-y-1/2">
      <div className="hud-panel w-44 space-y-1">
        <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-neon-green/60">
          Mensurations
        </div>
        {Object.entries(measurements).map(([key, value]) => (
          <div key={key} className="flex justify-between font-mono text-xs">
            <span className="text-neon-green/60">{LABELS[key] ?? key}</span>
            <span className="text-neon-green">{value} cm</span>
          </div>
        ))}
      </div>
    </div>
  );
}
