"use client";

import { useCallback, useEffect, useState } from "react";
import { BodyScanMode } from "@/components/scan/BodyScanMode";
import { ClothingScanMode } from "@/components/scan/ClothingScanMode";
import { ModeSelector } from "@/components/ui/ModeSelector";
import { clearProfile, loadProfile, saveProfile } from "@/lib/storage";
import { sounds } from "@/lib/sounds";
import type { ScanMode, UserProfile } from "@/types";

export function VisionApp() {
  const [mode, setMode] = useState<ScanMode>("body");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setProfile(loadProfile());
    setLoaded(true);
  }, []);

  const handleProfileComplete = useCallback((p: UserProfile) => {
    saveProfile(p);
    setProfile(p);
    setMode("clothing");
  }, []);

  const handleReset = useCallback(() => {
    clearProfile();
    setProfile(null);
    setMode("body");
  }, []);

  if (!loaded) {
    return (
      <div className="flex h-screen items-center justify-center bg-black">
        <p className="font-mono text-neon-green animate-pulse">Initialisation...</p>
      </div>
    );
  }

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-black">
      {/* Header */}
      <div className="pointer-events-none absolute left-0 right-0 top-0 z-30 flex items-center justify-between p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="pointer-events-auto">
          <ModeSelector
            mode={mode}
            onModeChange={(m) => {
              sounds.tap();
              setMode(m);
            }}
            hasProfile={!!profile}
          />
        </div>
        {profile && (
          <button
            type="button"
            onClick={() => {
              sounds.tap();
              handleReset();
            }}
            className="touch-manipulation pointer-events-auto min-h-10 px-2 font-mono text-[10px] uppercase text-white/30 active:text-red-400"
          >
            Reset profil
          </button>
        )}
      </div>

      {/* Modes */}
      {mode === "body" ? (
        <BodyScanMode onComplete={handleProfileComplete} existingProfile={profile} />
      ) : profile ? (
        <ClothingScanMode profile={profile} />
      ) : null}
    </div>
  );
}
