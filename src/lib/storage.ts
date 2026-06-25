import type { UserProfile } from "@/types";

const STORAGE_KEY = "ai-vision-profile";

export function saveProfile(profile: UserProfile): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
}

export function loadProfile(): UserProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function clearProfile(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}

export function createProfile(
  name: string,
  gender: UserProfile["gender"],
  measurements: UserProfile["measurements"]
): UserProfile {
  const now = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    name,
    gender,
    measurements,
    createdAt: now,
    updatedAt: now,
  };
}
