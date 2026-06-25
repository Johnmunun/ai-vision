import type { BodyMeasurements, FitAnalysis, FitVerdict, GarmentMeasurements, GarmentType } from "@/types";

const TOLERANCE = {
  perfect: 3,
  good: 6,
  acceptable: 10,
};

function compareMeasure(user: number, garment: number | undefined): number | null {
  if (garment === undefined || garment <= 0) return null;
  return Math.abs(user - garment);
}

function scoreFromDelta(delta: number | null): number {
  if (delta === null) return 50;
  if (delta <= TOLERANCE.perfect) return 100;
  if (delta <= TOLERANCE.good) return 85;
  if (delta <= TOLERANCE.acceptable) return 65;
  if (delta <= 15) return 40;
  return 15;
}

function verdictFromScore(score: number, hasTight: boolean, hasLoose: boolean): FitVerdict {
  if (score >= 92) return "parfait";
  if (score >= 75) return "bon";
  if (hasTight && !hasLoose) return "serre";
  if (hasLoose && !hasTight) return "large";
  if (score >= 50) return "bon";
  return "incompatible";
}

export function analyzeFit(
  user: BodyMeasurements,
  garment: GarmentMeasurements
): FitAnalysis {
  const details: string[] = [];
  const scores: number[] = [];
  let tightCount = 0;
  let looseCount = 0;

  const checks: { label: string; userVal: number; garmentVal?: number }[] = [];

  switch (garment.type) {
    case "haut":
    case "veste":
      checks.push(
        { label: "Poitrine", userVal: user.chest, garmentVal: garment.chest },
        { label: "Épaules", userVal: user.shoulderWidth, garmentVal: garment.shoulderWidth },
        { label: "Longueur", userVal: user.height * 0.35, garmentVal: garment.length }
      );
      break;
    case "bas":
      checks.push(
        { label: "Taille", userVal: user.waist, garmentVal: garment.waist },
        { label: "Hanches", userVal: user.hips, garmentVal: garment.hips },
        { label: "Entrejambe", userVal: user.inseam, garmentVal: garment.length }
      );
      break;
    case "robe":
      checks.push(
        { label: "Poitrine", userVal: user.chest, garmentVal: garment.chest },
        { label: "Taille", userVal: user.waist, garmentVal: garment.waist },
        { label: "Hanches", userVal: user.hips, garmentVal: garment.hips },
        { label: "Longueur", userVal: user.height * 0.55, garmentVal: garment.length }
      );
      break;
    default:
      checks.push(
        { label: "Poitrine", userVal: user.chest, garmentVal: garment.chest },
        { label: "Taille", userVal: user.waist, garmentVal: garment.waist }
      );
  }

  for (const check of checks) {
    if (check.garmentVal === undefined) continue;
    const delta = compareMeasure(check.userVal, check.garmentVal);
    if (delta === null) continue;

    const s = scoreFromDelta(delta);
    scores.push(s);

    if (check.garmentVal < check.userVal - TOLERANCE.good) tightCount++;
    if (check.garmentVal > check.userVal + TOLERANCE.good) looseCount++;

    const status =
      delta <= TOLERANCE.perfect ? "✓" : delta <= TOLERANCE.good ? "~" : delta <= TOLERANCE.acceptable ? "△" : "✗";
    details.push(`${status} ${check.label}: vous ${check.userVal}cm → vêtement ${check.garmentVal}cm`);
  }

  const score =
    scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 30;

  const verdict = verdictFromScore(score, tightCount > looseCount, looseCount > tightCount);

  const messages: Record<FitVerdict, string> = {
    parfait: "Ce vêtement vous convient parfaitement.",
    bon: "Bonne correspondance — essayage recommandé pour confirmer.",
    serre: "Risque de serrement — envisagez une taille au-dessus.",
    large: "Vêtement probablement trop ample pour vous.",
    incompatible: "Incompatible avec votre morphologie.",
  };

  return { verdict, score, message: messages[verdict], details };
}

/** Estime les dimensions d'un vêtement porté par une personne détectée */
export function estimateGarmentFromPose(
  shoulderWidthCm: number,
  hipWidthCm: number,
  torsoHeightCm: number,
  inseamCm: number,
  aspectRatio: number
): GarmentMeasurements {
  let type: GarmentType = "inconnu";

  if (aspectRatio > 1.4) {
    type = "bas";
    return {
      type,
      waist: round(hipWidthCm * 1.6),
      hips: round(hipWidthCm * 2.0),
      length: round(inseamCm * 0.95),
      confidence: 0.7,
    };
  }

  if (aspectRatio < 0.85) {
    type = "robe";
    return {
      type,
      chest: round(shoulderWidthCm * 2.0),
      waist: round(hipWidthCm * 1.5),
      hips: round(hipWidthCm * 2.0),
      length: round(torsoHeightCm * 2.2),
      confidence: 0.65,
    };
  }

  type = aspectRatio > 1.1 ? "veste" : "haut";
  return {
    type,
    chest: round(shoulderWidthCm * 2.05),
    shoulderWidth: round(shoulderWidthCm),
    length: round(torsoHeightCm * (type === "veste" ? 1.15 : 1.0)),
    confidence: 0.75,
  };
}

/** Estime un vêtement statique (mur, cintre, portant) via bounding box */
export function estimateGarmentFromBBox(
  bboxWidthPx: number,
  bboxHeightPx: number,
  frameHeightPx: number,
  referenceHeightCm: number
): GarmentMeasurements {
  const scale = referenceHeightCm / frameHeightPx;
  const widthCm = bboxWidthPx * scale;
  const heightCm = bboxHeightPx * scale;
  const aspect = bboxHeightPx / bboxWidthPx;

  if (aspect > 1.5) {
    return {
      type: "bas",
      waist: round(widthCm * 1.7),
      hips: round(widthCm * 2.1),
      length: round(heightCm),
      confidence: 0.55,
    };
  }

  if (aspect < 0.9) {
    return {
      type: "robe",
      chest: round(widthCm * 1.9),
      waist: round(widthCm * 1.5),
      hips: round(widthCm * 1.85),
      length: round(heightCm),
      confidence: 0.5,
    };
  }

  return {
    type: aspect > 1.15 ? "veste" : "haut",
    chest: round(widthCm * 2.0),
    shoulderWidth: round(widthCm * 0.95),
    length: round(heightCm),
    confidence: 0.55,
  };
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}
