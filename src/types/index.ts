export interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

export interface BodyMeasurements {
  height: number;
  shoulderWidth: number;
  chest: number;
  waist: number;
  hips: number;
  inseam: number;
  armLength: number;
  neck: number;
}

export interface UserProfile {
  id: string;
  name: string;
  gender: "homme" | "femme" | "autre";
  measurements: BodyMeasurements;
  createdAt: string;
  updatedAt: string;
}

export type GarmentType = "haut" | "bas" | "robe" | "veste" | "inconnu";

export interface GarmentMeasurements {
  type: GarmentType;
  chest?: number;
  waist?: number;
  hips?: number;
  length?: number;
  shoulderWidth?: number;
  confidence: number;
}

export type FitVerdict = "parfait" | "bon" | "serre" | "large" | "incompatible";

export interface FitAnalysis {
  verdict: FitVerdict;
  score: number;
  message: string;
  details: string[];
}

export type ScanMode = "body" | "clothing";

export interface PoseResult {
  landmarks: Landmark[];
  timestamp: number;
}
