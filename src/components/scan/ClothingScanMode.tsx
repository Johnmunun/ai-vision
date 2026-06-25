"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VisionCanvas } from "@/components/scan/VisionCanvas";
import { HUD } from "@/components/ui/HUD";
import { useCamera } from "@/hooks/useCamera";
import { usePoseDetection } from "@/hooks/usePoseDetection";
import { analyzeFit } from "@/lib/fit-analysis";
import { detectGarmentOnPerson, detectStaticGarment } from "@/lib/garment-detection";
import type { BBox } from "@/lib/garment-detection";
import type { FitAnalysis, GarmentMeasurements, UserProfile } from "@/types";

interface ClothingScanModeProps {
  profile: UserProfile;
}

export function ClothingScanMode({ profile }: ClothingScanModeProps) {
  const { videoRef, isReady, error, start, stop } = useCamera("environment");
  const { landmarks, isLoading, error: poseError, startDetection, stopDetection } =
    usePoseDetection();

  const [garmentBBox, setGarmentBBox] = useState<BBox | null>(null);
  const [garment, setGarment] = useState<GarmentMeasurements | null>(null);
  const [fitResult, setFitResult] = useState<FitAnalysis | null>(null);
  const [targetMode, setTargetMode] = useState<"person" | "static">("static");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const analyzeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    start();
    return () => stop();
  }, [start, stop]);

  useEffect(() => {
    if (isReady && videoRef.current && !isLoading) {
      startDetection(videoRef.current);
    }
    return () => stopDetection();
  }, [isReady, isLoading, videoRef, startDetection, stopDetection]);

  const analyzeFrame = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;

    const w = video.videoWidth;
    const h = video.videoHeight;
    if (!w || !h) return;

    let detection: { bbox: BBox; garment: GarmentMeasurements } | null = null;

    if (targetMode === "person" && landmarks) {
      detection = detectGarmentOnPerson(
        landmarks,
        profile.measurements.height,
        w,
        h
      );
    }

    if (!detection) {
      if (!offscreenRef.current) {
        offscreenRef.current = document.createElement("canvas");
      }
      const canvas = offscreenRef.current;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, w, h);
      const imageData = ctx.getImageData(0, 0, w, h);
      detection = detectStaticGarment(imageData, profile.measurements.height);
    }

    if (detection) {
      setGarmentBBox(detection.bbox);
      setGarment(detection.garment);
      setFitResult(analyzeFit(profile.measurements, detection.garment));
    }
  }, [landmarks, profile, targetMode, videoRef]);

  const toggleAnalyzing = useCallback(() => {
    if (isAnalyzing) {
      if (analyzeIntervalRef.current) clearInterval(analyzeIntervalRef.current);
      setIsAnalyzing(false);
    } else {
      setIsAnalyzing(true);
      analyzeFrame();
      analyzeIntervalRef.current = setInterval(analyzeFrame, 500);
    }
  }, [isAnalyzing, analyzeFrame]);

  useEffect(() => {
    return () => {
      if (analyzeIntervalRef.current) clearInterval(analyzeIntervalRef.current);
    };
  }, []);

  const verdictColor = (verdict?: string) => {
    switch (verdict) {
      case "parfait":
      case "bon":
        return "text-neon-green";
      case "serre":
      case "large":
        return "text-yellow-400";
      default:
        return "text-red-400";
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-black">
      <video
        ref={videoRef}
        className="h-full w-full object-cover"
        playsInline
        muted
      />

      {isReady && (
        <VisionCanvas
          video={videoRef.current}
          landmarks={targetMode === "person" ? landmarks : null}
          mode="clothing"
          garmentBBox={garmentBBox}
          fitResult={fitResult}
        />
      )}

      <HUD
        title="ANALYSE VÊTEMENT"
        status={isAnalyzing ? "SCAN ACTIF" : "EN ATTENTE"}
        statusColor={isAnalyzing ? "text-neon-cyan" : "text-neon-green/50"}
      />

      <div className="absolute bottom-0 left-0 right-0 z-20 space-y-3 p-4">
        {/* Sélecteur de cible */}
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={() => setTargetMode("static")}
            className={`rounded border px-3 py-1.5 font-mono text-[10px] uppercase ${
              targetMode === "static"
                ? "border-neon-cyan bg-neon-cyan/10 text-neon-cyan"
                : "border-white/20 text-white/40"
            }`}
          >
            Mur / Portant
          </button>
          <button
            type="button"
            onClick={() => setTargetMode("person")}
            className={`rounded border px-3 py-1.5 font-mono text-[10px] uppercase ${
              targetMode === "person"
                ? "border-neon-cyan bg-neon-cyan/10 text-neon-cyan"
                : "border-white/20 text-white/40"
            }`}
          >
            Sur une personne
          </button>
        </div>

        {/* Résultat */}
        {fitResult && garment && (
          <div className="mx-auto max-w-md rounded-lg border border-neon-cyan/30 bg-black/90 p-4 backdrop-blur">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-widest text-neon-cyan/60">
                {garment.type} — confiance {Math.round(garment.confidence * 100)}%
              </span>
              <span className={`font-mono text-lg font-bold uppercase ${verdictColor(fitResult.verdict)}`}>
                {fitResult.verdict}
              </span>
            </div>
            <p className="mt-1 font-mono text-sm text-white/80">{fitResult.message}</p>
            <div className="mt-2 space-y-0.5">
              {fitResult.details.map((d) => (
                <p key={d} className="font-mono text-[10px] text-neon-cyan/60">
                  {d}
                </p>
              ))}
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-neon-cyan transition-all"
                style={{ width: `${fitResult.score}%` }}
              />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={toggleAnalyzing}
          disabled={isLoading}
          className={`mx-auto block w-full max-w-md rounded py-3 font-mono text-sm uppercase tracking-widest transition ${
            isAnalyzing
              ? "bg-red-500/20 text-red-400"
              : "bg-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/30"
          }`}
        >
          {isLoading
            ? "Chargement IA..."
            : isAnalyzing
              ? "Arrêter l'analyse"
              : "Analyser le vêtement"}
        </button>

        <p className="text-center font-mono text-[10px] text-white/30">
          Profil : {profile.name} — Poitrine {profile.measurements.chest}cm · Taille{" "}
          {profile.measurements.waist}cm
        </p>
      </div>

      {(error || poseError) && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/80">
          <p className="font-mono text-sm text-red-400">{error || poseError}</p>
        </div>
      )}
    </div>
  );
}
