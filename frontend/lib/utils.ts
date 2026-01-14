import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Safely parse JSON from localStorage, handling cases where the value
 * might be the literal string "undefined", invalid JSON, or not present.
 */
export function parseLocalJSON<T = any>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = localStorage.getItem(key);
  if (!raw || raw === "undefined") return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch (err) {
    console.warn(`Failed to parse localStorage.${key}`, err);
    localStorage.removeItem(key);
    return fallback;
  }
}
