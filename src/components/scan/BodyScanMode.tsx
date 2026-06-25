"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VisionCanvas } from "@/components/scan/VisionCanvas";
import { CameraFlipButton } from "@/components/ui/CameraFlipButton";
import { HUD, MeasurementsHUD } from "@/components/ui/HUD";
import { useCamera } from "@/hooks/useCamera";
import { usePoseDetection } from "@/hooks/usePoseDetection";
import { averageMeasurements, estimateMeasurements } from "@/lib/measurements";
import { sounds } from "@/lib/sounds";
import type { BodyMeasurements, UserProfile } from "@/types";

interface BodyScanModeProps {
  onComplete: (profile: UserProfile) => void;
  existingProfile?: UserProfile | null;
}

const SCAN_DURATION_MS = 5000;
const SAMPLE_INTERVAL_MS = 200;

export function BodyScanMode({ onComplete, existingProfile }: BodyScanModeProps) {
  const { videoRef, facingMode, flipCamera, isReady, error } = useCamera("user");
  const { landmarks, isLoading, error: poseError, startDetection, stopDetection } =
    usePoseDetection();

  const [userHeight, setUserHeight] = useState(existingProfile?.measurements.height ?? 170);
  const [gender, setGender] = useState<UserProfile["gender"]>(
    existingProfile?.gender ?? "autre"
  );
  const [name, setName] = useState(existingProfile?.name ?? "");
  const [phase, setPhase] = useState<"setup" | "scanning" | "done">("setup");
  const [scanProgress, setScanProgress] = useState(0);
  const [liveMeasurements, setLiveMeasurements] = useState<BodyMeasurements | null>(null);
  const [finalMeasurements, setFinalMeasurements] = useState<BodyMeasurements | null>(null);

  const samplesRef = useRef<BodyMeasurements[]>([]);
  const scanStartRef = useRef(0);
  const lastTickRef = useRef(0);

  useEffect(() => {
    if (isReady && videoRef.current && !isLoading) {
      startDetection(videoRef.current);
    }
    return () => stopDetection();
  }, [isReady, isLoading, videoRef, startDetection, stopDetection, facingMode]);

  useEffect(() => {
    if (!landmarks || !videoRef.current || phase !== "scanning") return;

    const video = videoRef.current;
    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) return;

    const m = estimateMeasurements(landmarks, userHeight, w, h);
    if (m) {
      setLiveMeasurements(m);

      const now = Date.now();
      if (
        samplesRef.current.length === 0 ||
        now - scanStartRef.current > samplesRef.current.length * SAMPLE_INTERVAL_MS
      ) {
        samplesRef.current.push(m);
      }
    }

    const elapsed = Date.now() - scanStartRef.current;
    const progress = Math.min(100, (elapsed / SCAN_DURATION_MS) * 100);
    setScanProgress(progress);

    if (Math.floor(progress / 20) > lastTickRef.current) {
      lastTickRef.current = Math.floor(progress / 20);
      sounds.scanTick();
    }

    if (elapsed >= SCAN_DURATION_MS) {
      const avg = averageMeasurements(samplesRef.current);
      if (avg) {
        setFinalMeasurements(avg);
        setPhase("done");
        stopDetection();
        sounds.scanComplete();
      }
    }
  }, [landmarks, phase, userHeight, videoRef, stopDetection]);

  const startScan = useCallback(() => {
    if (!name.trim()) return;
    sounds.scanStart();
    samplesRef.current = [];
    scanStartRef.current = Date.now();
    lastTickRef.current = 0;
    setScanProgress(0);
    setPhase("scanning");
    setFinalMeasurements(null);
  }, [name]);

  const saveProfile = useCallback(() => {
    if (!finalMeasurements) return;
    sounds.tap();
    const profile: UserProfile = {
      id: existingProfile?.id ?? crypto.randomUUID(),
      name: name.trim(),
      gender,
      measurements: finalMeasurements,
      createdAt: existingProfile?.createdAt ?? new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    onComplete(profile);
  }, [finalMeasurements, name, gender, existingProfile, onComplete]);

  const displayMeasurements = phase === "done" ? finalMeasurements : liveMeasurements;

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      <video
        ref={videoRef}
        className={`h-full w-full object-cover ${facingMode === "user" ? "mirror" : ""}`}
        playsInline
        muted
      />

      {isReady && (
        <VisionCanvas
          video={videoRef.current}
          landmarks={landmarks}
          mode="body"
          scanProgress={phase === "scanning" ? scanProgress : 0}
        />
      )}

      <HUD
        title="SCAN CORPOREL"
        status={
          phase === "setup"
            ? "EN ATTENTE"
            : phase === "scanning"
              ? "ANALYSE EN COURS..."
              : "SCAN TERMINÉ"
        }
      />

      {displayMeasurements && phase !== "setup" && (
        <MeasurementsHUD measurements={displayMeasurements} visible />
      )}

      <div className="pointer-events-none absolute right-4 top-20 z-40">
        <CameraFlipButton onFlip={flipCamera} facingMode={facingMode} />
      </div>

      <div className="controls-panel p-4">
        {phase === "setup" && (
          <div className="mx-auto max-w-md space-y-3 rounded-lg border border-neon-green/30 bg-black/90 p-4 backdrop-blur">
            <p className="font-mono text-xs text-neon-green/70">
              Placez-vous face à la caméra, corps entier visible. Indiquez votre taille pour
              calibrer les mensurations.
            </p>
            <input
              type="text"
              placeholder="Votre prénom"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded border border-neon-green/30 bg-black px-3 py-3 font-mono text-base text-neon-green placeholder:text-neon-green/30 focus:border-neon-green focus:outline-none"
            />
            <div className="flex gap-2">
              {(["homme", "femme", "autre"] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    sounds.tap();
                    setGender(g);
                  }}
                  className={`touch-manipulation min-h-11 flex-1 rounded border py-2 font-mono text-xs uppercase active:scale-95 ${
                    gender === g
                      ? "border-neon-green bg-neon-green/10 text-neon-green"
                      : "border-neon-green/20 text-neon-green/40"
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3">
              <label className="font-mono text-xs text-neon-green/70">Taille (cm)</label>
              <input
                type="range"
                min={140}
                max={210}
                value={userHeight}
                onChange={(e) => setUserHeight(Number(e.target.value))}
                className="flex-1 accent-neon-green"
              />
              <span className="w-12 font-mono text-sm text-neon-green">{userHeight}</span>
            </div>
            <button
              type="button"
              onClick={startScan}
              disabled={!name.trim()}
              className="touch-manipulation w-full min-h-14 rounded bg-neon-green/30 py-4 font-mono text-sm font-bold uppercase tracking-widest text-neon-green active:scale-[0.98] disabled:opacity-40"
            >
              {isLoading ? "Chargement IA..." : "Lancer le scan"}
            </button>
          </div>
        )}

        {phase === "scanning" && (
          <div className="text-center font-mono text-sm text-neon-green/70">
            Restez immobile — scan en cours ({Math.round(scanProgress)}%)
          </div>
        )}

        {phase === "done" && finalMeasurements && (
          <div className="mx-auto max-w-md space-y-3 rounded-lg border border-neon-green/30 bg-black/90 p-4 backdrop-blur">
            <p className="font-mono text-sm text-neon-green">
              Profil morphologique enregistré pour {name}
            </p>
            <button
              type="button"
              onClick={saveProfile}
              className="touch-manipulation w-full min-h-14 rounded bg-neon-green py-4 font-mono text-sm font-bold uppercase tracking-widest text-black active:scale-[0.98]"
            >
              Confirmer &amp; continuer
            </button>
            <button
              type="button"
              onClick={() => {
                sounds.tap();
                setPhase("setup");
              }}
              className="touch-manipulation w-full min-h-11 py-2 font-mono text-xs text-neon-green/50 active:text-neon-green"
            >
              Rescanner
            </button>
          </div>
        )}
      </div>

      {(error || poseError) && (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">
          <p className="text-center font-mono text-sm text-red-400">{error || poseError}</p>
        </div>
      )}
    </div>
  );
}
