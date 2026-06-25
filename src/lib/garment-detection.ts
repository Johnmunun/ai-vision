import type { GarmentMeasurements, Landmark } from "@/types";
import { POSE, midpoint, pixelDistance } from "./pose-landmarks";
import { estimateGarmentFromBBox, estimateGarmentFromPose } from "./fit-analysis";

export interface BBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Détecte une zone vêtement sur une personne via pose */
export function detectGarmentOnPerson(
  landmarks: Landmark[],
  userHeightCm: number,
  frameWidth: number,
  frameHeight: number
): { bbox: BBox; garment: GarmentMeasurements } | null {
  const ls = landmarks[POSE.LEFT_SHOULDER];
  const rs = landmarks[POSE.RIGHT_SHOULDER];
  const lh = landmarks[POSE.LEFT_HIP];
  const rh = landmarks[POSE.RIGHT_HIP];
  const la = landmarks[POSE.LEFT_ANKLE];
  const ra = landmarks[POSE.RIGHT_ANKLE];

  if (!ls || !rs || !lh || !rh) return null;
  if ((ls.visibility ?? 1) < 0.5 || (rs.visibility ?? 1) < 0.5) return null;

  const shoulderMid = midpoint(ls, rs);
  const hipMid = midpoint(lh, rh);

  const bodyScale = userHeightCm / pixelDistance(shoulderMid, midpoint(la ?? lh, ra ?? rh), frameWidth, frameHeight);

  const shoulderWidthCm =
    pixelDistance(ls, rs, frameWidth, frameHeight) * bodyScale;
  const hipWidthCm = pixelDistance(lh, rh, frameWidth, frameHeight) * bodyScale;
  const torsoHeightCm = pixelDistance(shoulderMid, hipMid, frameWidth, frameHeight) * bodyScale;
  const inseamCm = la && ra
    ? pixelDistance(hipMid, midpoint(la, ra), frameWidth, frameHeight) * bodyScale
    : torsoHeightCm * 1.5;

  const minX = Math.min(ls.x, rs.x, lh.x, rh.x) - 0.05;
  const maxX = Math.max(ls.x, rs.x, lh.x, rh.x) + 0.05;
  const minY = Math.min(ls.y, rs.y) - 0.03;
  const maxY = la && ra ? Math.max(lh.y, rh.y, la.y, ra.y) + 0.02 : Math.max(lh.y, rh.y) + 0.1;

  const bbox: BBox = {
    x: minX * frameWidth,
    y: minY * frameHeight,
    width: (maxX - minX) * frameWidth,
    height: (maxY - minY) * frameHeight,
  };

  const aspect = bbox.height / bbox.width;
  const garment = estimateGarmentFromPose(shoulderWidthCm, hipWidthCm, torsoHeightCm, inseamCm, aspect);

  return { bbox, garment };
}

/** Détection heuristique de vêtement statique (mur, portant, cintre) */
export function detectStaticGarment(
  imageData: ImageData,
  referenceHeightCm: number
): { bbox: BBox; garment: GarmentMeasurements } | null {
  const { width, height, data } = imageData;
  const cx = Math.floor(width / 2);
  const cy = Math.floor(height / 2);
  const scanW = Math.floor(width * 0.5);
  const scanH = Math.floor(height * 0.7);

  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let pixelCount = 0;

  const x0 = cx - Math.floor(scanW / 2);
  const y0 = cy - Math.floor(scanH / 2);

  for (let y = y0; y < y0 + scanH; y += 2) {
    for (let x = x0; x < x0 + scanW; x += 2) {
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      // Exclure peau approximative et fond très sombre/clair uniforme
      const isSkin = r > 180 && g > 120 && b > 80 && r > g && g > b * 0.8;
      const brightness = (r + g + b) / 3;
      const saturation = Math.max(r, g, b) - Math.min(r, g, b);

      if (isSkin || brightness < 25 || brightness > 245 || saturation < 15) continue;

      pixelCount++;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }

  if (pixelCount < 80 || maxX <= minX || maxY <= minY) return null;

  const pad = 8;
  const bbox: BBox = {
    x: Math.max(0, minX - pad),
    y: Math.max(0, minY - pad),
    width: Math.min(width, maxX - minX + pad * 2),
    height: Math.min(height, maxY - minY + pad * 2),
  };

  const garment = estimateGarmentFromBBox(bbox.width, bbox.height, height, referenceHeightCm);
  return { bbox, garment };
}
