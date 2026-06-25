"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface CameraState {
  stream: MediaStream | null;
  error: string | null;
  isReady: boolean;
}

export function useCamera(facingMode: "user" | "environment" = "user") {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<CameraState>({
    stream: null,
    error: null,
    isReady: false,
  });

  const start = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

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
  }, [facingMode]);

  const stop = useCallback(() => {
    setState((prev) => {
      prev.stream?.getTracks().forEach((t) => t.stop());
      return { stream: null, error: null, isReady: false };
    });
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      state.stream?.getTracks().forEach((t) => t.stop());
    };
  }, [state.stream]);

  return { videoRef, ...state, start, stop };
}
