"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Landmark } from "@/types";

export interface PoseDetectionState {
  landmarks: Landmark[] | null;
  isLoading: boolean;
  error: string | null;
}

interface PoseLandmarkerInstance {
  detectForVideo: (
    video: HTMLVideoElement,
    timestamp: number
  ) => { landmarks: Array<Array<{ x: number; y: number; z: number; visibility?: number }>> };
}

export function usePoseDetection() {
  const landmarkerRef = useRef<PoseLandmarkerInstance | null>(null);

  const [state, setState] = useState<PoseDetectionState>({
    landmarks: null,
    isLoading: true,
    error: null,
  });

  const rafRef = useRef<number>(0);
  const lastVideoRef = useRef<HTMLVideoElement | null>(null);
  const activeRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const { PoseLandmarker, FilesetResolver } = vision;

        const fileset = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
        );

        const landmarker = await PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        if (!cancelled) {
          landmarkerRef.current = landmarker;
          setState((s) => ({ ...s, isLoading: false }));
        }
      } catch (err) {
        if (!cancelled) {
          setState({
            landmarks: null,
            isLoading: false,
            error: err instanceof Error ? err.message : "Erreur MediaPipe",
          });
        }
      }
    }

    init();
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const detectLoop = useCallback(() => {
    const video = lastVideoRef.current;
    const landmarker = landmarkerRef.current;

    if (!activeRef.current || !video || !landmarker || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(detectLoop);
      return;
    }

    try {
      const result = landmarker.detectForVideo(video, performance.now());
      const raw = result.landmarks[0];
      if (raw) {
        setState((s) => ({
          ...s,
          landmarks: raw.map((p) => ({
            x: p.x,
            y: p.y,
            z: p.z,
            visibility: p.visibility,
          })),
        }));
      }
    } catch {
      // ignore frame errors
    }

    rafRef.current = requestAnimationFrame(detectLoop);
  }, []);

  const startDetection = useCallback(
    (video: HTMLVideoElement) => {
      lastVideoRef.current = video;
      activeRef.current = true;
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(detectLoop);
    },
    [detectLoop]
  );

  const stopDetection = useCallback(() => {
    activeRef.current = false;
    cancelAnimationFrame(rafRef.current);
    setState((s) => ({ ...s, landmarks: null }));
  }, []);

  return { ...state, startDetection, stopDetection };
}
