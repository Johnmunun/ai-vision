"use client";

import type { ScanMode } from "@/types";

interface ModeSelectorProps {
  mode: ScanMode;
  onModeChange: (mode: ScanMode) => void;
  hasProfile: boolean;
}

export function ModeSelector({ mode, onModeChange, hasProfile }: ModeSelectorProps) {
  return (
    <div className="flex gap-2 rounded-lg border border-neon-green/30 bg-black/80 p-1 backdrop-blur">
      <button
        type="button"
        onClick={() => onModeChange("body")}
        className={`touch-manipulation min-h-11 rounded-md px-4 py-2.5 font-mono text-xs uppercase tracking-wider active:scale-95 ${
          mode === "body"
            ? "bg-neon-green/20 text-neon-green shadow-[0_0_12px_rgba(0,255,136,0.3)]"
            : "text-neon-green/50 hover:text-neon-green"
        }`}
      >
        Scan Corps
      </button>
      <button
        type="button"
        onClick={() => onModeChange("clothing")}
        disabled={!hasProfile}
        title={!hasProfile ? "Scannez d'abord votre corps" : undefined}
        className={`touch-manipulation min-h-11 rounded-md px-4 py-2.5 font-mono text-xs uppercase tracking-wider active:scale-95 ${
          mode === "clothing"
            ? "bg-neon-cyan/20 text-neon-cyan shadow-[0_0_12px_rgba(0,212,255,0.3)]"
            : hasProfile
              ? "text-neon-cyan/50 hover:text-neon-cyan"
              : "cursor-not-allowed text-white/20"
        }`}
      >
        Scan Vêtement
      </button>
    </div>
  );
}
