"use client";

import { sounds } from "@/lib/sounds";

interface CameraFlipButtonProps {
  onFlip: () => void;
  facingMode: "user" | "environment";
}

export function CameraFlipButton({ onFlip, facingMode }: CameraFlipButtonProps) {
  return (
    <button
      type="button"
      onClick={() => {
        sounds.flip();
        onFlip();
      }}
      aria-label="Retourner la caméra"
      className="touch-manipulation pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full border border-neon-green/40 bg-black/80 text-neon-green shadow-[0_0_12px_rgba(0,255,136,0.2)] backdrop-blur active:scale-95"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="h-5 w-5"
        aria-hidden
      >
        <path d="M11 19H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />
        <path d="M13 5h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-5" />
        <circle cx="12" cy="12" r="3" />
        <path d="m18 22-3-3 3-3" />
        <path d="m6 2 3 3-3 3" />
      </svg>
      <span className="sr-only">
        {facingMode === "user" ? "Caméra avant" : "Caméra arrière"}
      </span>
    </button>
  );
}
