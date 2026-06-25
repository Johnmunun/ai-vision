"use client";

import { useEffect, useRef } from "react";
import type { BBox } from "@/lib/garment-detection";
import type { FitAnalysis, Landmark } from "@/types";
import { SKELETON_CONNECTIONS } from "@/lib/pose-landmarks";

interface VisionCanvasProps {
  video: HTMLVideoElement | null;
  landmarks: Landmark[] | null;
  mode: "body" | "clothing";
  garmentBBox?: BBox | null;
  fitResult?: FitAnalysis | null;
  scanProgress?: number;
}

export function VisionCanvas({
  video,
  landmarks,
  mode,
  garmentBBox,
  fitResult,
  scanProgress = 0,
}: VisionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    function draw() {
      if (!ctx || !canvas || !video) return;

      const w = video.videoWidth || 1280;
      const h = video.videoHeight || 720;

      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;

      ctx.clearRect(0, 0, w, h);

      drawScanLines(ctx, w, h);
      drawCorners(ctx, w, h);

      if (landmarks) {
        drawSkeleton(ctx, landmarks, w, h, mode);
        if (mode === "body") {
          drawMeasurementLines(ctx, landmarks, w, h);
        }
      }

      if (garmentBBox) {
        drawGarmentBox(ctx, garmentBBox, fitResult);
      }

      if (mode === "body" && scanProgress > 0) {
        drawProgressRing(ctx, w, h, scanProgress);
      }

      drawHUDText(ctx, w, h, mode, fitResult);

      animId = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(animId);
  }, [video, landmarks, mode, garmentBBox, fitResult, scanProgress]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full object-cover"
    />
  );
}

function drawScanLines(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const time = Date.now() / 1000;
  const y = ((time * 120) % (h + 100)) - 50;

  const grad = ctx.createLinearGradient(0, y - 30, 0, y + 30);
  grad.addColorStop(0, "rgba(0, 255, 136, 0)");
  grad.addColorStop(0.5, "rgba(0, 255, 136, 0.15)");
  grad.addColorStop(1, "rgba(0, 255, 136, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, y - 30, w, 60);
}

function drawCorners(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const len = 40;
  const pad = 20;
  ctx.strokeStyle = "rgba(0, 255, 136, 0.8)";
  ctx.lineWidth = 2;

  const corners = [
    [pad, pad, 1, 1],
    [w - pad, pad, -1, 1],
    [pad, h - pad, 1, -1],
    [w - pad, h - pad, -1, -1],
  ] as const;

  for (const [x, y, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x, y + dy * len);
    ctx.lineTo(x, y);
    ctx.lineTo(x + dx * len, y);
    ctx.stroke();
  }
}

function drawSkeleton(
  ctx: CanvasRenderingContext2D,
  landmarks: Landmark[],
  w: number,
  h: number,
  mode: "body" | "clothing"
) {
  const color = mode === "body" ? "#00ff88" : "#00d4ff";

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 8;

  for (const [a, b] of SKELETON_CONNECTIONS) {
    const la = landmarks[a];
    const lb = landmarks[b];
    if (!la || !lb || (la.visibility ?? 1) < 0.4 || (lb.visibility ?? 1) < 0.4) continue;

    ctx.beginPath();
    ctx.moveTo(la.x * w, la.y * h);
    ctx.lineTo(lb.x * w, lb.y * h);
    ctx.stroke();
  }

  for (const lm of landmarks) {
    if ((lm.visibility ?? 1) < 0.4) continue;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(lm.x * w, lm.y * h, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.shadowBlur = 0;
}

function drawMeasurementLines(
  ctx: CanvasRenderingContext2D,
  landmarks: Landmark[],
  w: number,
  h: number
) {
  const ls = landmarks[11];
  const rs = landmarks[12];
  const lh = landmarks[23];
  const rh = landmarks[24];

  if (!ls || !rs) return;

  ctx.strokeStyle = "rgba(255, 200, 0, 0.9)";
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);

  // Épaules
  ctx.beginPath();
  ctx.moveTo(ls.x * w, ls.y * h - 15);
  ctx.lineTo(rs.x * w, rs.y * h - 15);
  ctx.stroke();

  ctx.font = "11px monospace";
  ctx.fillStyle = "rgba(255, 200, 0, 0.9)";
  ctx.fillText("ÉPAULES", ((ls.x + rs.x) / 2) * w - 25, ls.y * h - 22);

  if (lh && rh) {
    ctx.beginPath();
    ctx.moveTo(lh.x * w, lh.y * h + 15);
    ctx.lineTo(rh.x * w, rh.y * h + 15);
    ctx.stroke();
    ctx.fillText("HANCHES", ((lh.x + rh.x) / 2) * w - 25, lh.y * h + 28);
  }

  ctx.setLineDash([]);
}

function drawGarmentBox(
  ctx: CanvasRenderingContext2D,
  bbox: BBox,
  fit?: FitAnalysis | null
) {
  const colors: Record<string, string> = {
    parfait: "#00ff88",
    bon: "#88ff00",
    serre: "#ff8800",
    large: "#ffaa00",
    incompatible: "#ff2244",
  };

  const color = fit ? colors[fit.verdict] ?? "#00d4ff" : "#00d4ff";

  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;

  ctx.strokeRect(bbox.x, bbox.y, bbox.width, bbox.height);

  // Coins animés
  const corners = [
    [bbox.x, bbox.y],
    [bbox.x + bbox.width, bbox.y],
    [bbox.x, bbox.y + bbox.height],
    [bbox.x + bbox.width, bbox.y + bbox.height],
  ];

  ctx.fillStyle = color;
  for (const [cx, cy] of corners) {
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
  }

  ctx.shadowBlur = 0;

  if (fit) {
    ctx.font = "bold 14px monospace";
    ctx.fillStyle = color;
    ctx.fillText(
      `${fit.verdict.toUpperCase()} — ${fit.score}%`,
      bbox.x,
      bbox.y - 10
    );
  }
}

function drawProgressRing(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  progress: number
) {
  const cx = w / 2;
  const cy = h * 0.12;
  const r = 36;

  ctx.strokeStyle = "rgba(0, 255, 136, 0.2)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#00ff88";
  ctx.beginPath();
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (progress / 100) * Math.PI * 2);
  ctx.stroke();

  ctx.font = "12px monospace";
  ctx.fillStyle = "#00ff88";
  ctx.textAlign = "center";
  ctx.fillText(`${Math.round(progress)}%`, cx, cy + 4);
  ctx.textAlign = "start";
}

function drawHUDText(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: "body" | "clothing",
  fit?: FitAnalysis | null
) {
  ctx.font = "11px monospace";
  ctx.fillStyle = "rgba(0, 255, 136, 0.7)";
  ctx.fillText(`MODE: ${mode === "body" ? "SCAN CORPOREL" : "ANALYSE VÊTEMENT"}`, 30, h - 40);
  ctx.fillText(`SYS: AI-VISION v0.1`, 30, h - 24);

  if (fit) {
    ctx.font = "13px monospace";
    ctx.fillStyle =
      fit.verdict === "parfait" || fit.verdict === "bon" ? "#00ff88" : "#ff6644";
    ctx.fillText(fit.message, 30, 50);
  }
}
