// Joins class names, skipping false and empty values. Components append a caller's
// className last; no class merging magic, so what you write is what you get.
import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}
