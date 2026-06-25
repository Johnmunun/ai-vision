import type { BodyMeasurements, Landmark } from "@/types";
import { POSE, midpoint, pixelDistance } from "./pose-landmarks";

function lm(landmarks: Landmark[], index: number): Landmark | null {
  const point = landmarks[index];
  if (!point || (point.visibility ?? 1) < 0.5) return null;
  return point;
}

/** Estime les mensurations à partir des landmarks pose + taille réelle (cm) */
export function estimateMeasurements(
  landmarks: Landmark[],
  userHeightCm: number,
  frameWidth: number,
  frameHeight: number
): BodyMeasurements | null {
  const leftShoulder = lm(landmarks, POSE.LEFT_SHOULDER);
  const rightShoulder = lm(landmarks, POSE.RIGHT_SHOULDER);
  const leftHip = lm(landmarks, POSE.LEFT_HIP);
  const rightHip = lm(landmarks, POSE.RIGHT_HIP);
  const leftAnkle = lm(landmarks, POSE.LEFT_ANKLE);
  const rightAnkle = lm(landmarks, POSE.RIGHT_ANKLE);
  const leftWrist = lm(landmarks, POSE.LEFT_WRIST);
  const rightWrist = lm(landmarks, POSE.RIGHT_WRIST);
  const nose = lm(landmarks, POSE.NOSE);

  if (!leftShoulder || !rightShoulder || !leftHip || !rightHip || !leftAnkle || !rightAnkle) {
    return null;
  }

  const ankleMid = midpoint(leftAnkle, rightAnkle);
  const shoulderMid = midpoint(leftShoulder, rightShoulder);
  const hipMid = midpoint(leftHip, rightHip);

  const headTop = nose ?? shoulderMid;
  const bodyHeightPx = pixelDistance(headTop, ankleMid, frameWidth, frameHeight);
  if (bodyHeightPx < 50) return null;

  const scale = userHeightCm / bodyHeightPx;

  const shoulderWidth = pixelDistance(leftShoulder, rightShoulder, frameWidth, frameHeight) * scale;
  const hipWidth = pixelDistance(leftHip, rightHip, frameWidth, frameHeight) * scale;
  const inseam = pixelDistance(hipMid, ankleMid, frameWidth, frameHeight) * scale;

  const leftArm =
    leftWrist && leftShoulder
      ? pixelDistance(leftShoulder, leftWrist, frameWidth, frameHeight) * scale
      : 0;
  const rightArm =
    rightWrist && rightShoulder
      ? pixelDistance(rightShoulder, rightWrist, frameWidth, frameHeight) * scale
      : 0;
  const armLength = leftArm && rightArm ? (leftArm + rightArm) / 2 : Math.max(leftArm, rightArm);

  // Approximations anthropométriques (largeur → tour de poitrine/taille/hanches)
  const chest = shoulderWidth * 2.1;
  const waist = hipWidth * 1.65;
  const hips = hipWidth * 2.05;
  const neck = shoulderWidth * 0.38;

  return {
    height: userHeightCm,
    shoulderWidth: round(shoulderWidth),
    chest: round(chest),
    waist: round(waist),
    hips: round(hips),
    inseam: round(inseam),
    armLength: round(armLength),
    neck: round(neck),
  };
}

/** Moyenne glissante pour stabiliser les mesures */
export function averageMeasurements(samples: BodyMeasurements[]): BodyMeasurements | null {
  if (samples.length === 0) return null;

  const keys = Object.keys(samples[0]) as (keyof BodyMeasurements)[];
  const result = {} as BodyMeasurements;

  for (const key of keys) {
    const values = samples.map((s) => s[key]);
    result[key] = round(values.reduce((a, b) => a + b, 0) / values.length);
  }

  return result;
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}
