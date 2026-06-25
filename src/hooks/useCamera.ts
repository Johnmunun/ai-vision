"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type FacingMode = "user" | "environment";

export interface CameraState {
  stream: MediaStream | null;
  error: string | null;
  isReady: boolean;
  facingMode: FacingMode;
}

export function useCamera(defaultFacing: FacingMode = "user") {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<FacingMode>(defaultFacing);
  const [state, setState] = useState<Omit<CameraState, "facingMode">>({
    stream: null,
    error: null,
    isReady: false,
  });

  const stopTracks = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const start = useCallback(async (facing: FacingMode) => {
    stopTracks();
    setState((s) => ({ ...s, isReady: false, error: null }));

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facing,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }

      setState({ stream, error: null, isReady: true });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Impossible d'accéder à la caméra";
      setState({ stream: null, error: message, isReady: false });
    }
  }, [stopTracks]);

  const flipCamera = useCallback(() => {
    setFacingMode((prev) => (prev === "user" ? "environment" : "user"));
  }, []);

  useEffect(() => {
    start(facingMode);
    return () => stopTracks();
  }, [facingMode, start, stopTracks]);

  return {
    videoRef,
    facingMode,
    flipCamera,
    ...state,
    restart: () => start(facingMode),
  };
}
