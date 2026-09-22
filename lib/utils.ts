import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateRandomId(length = 8): string {
  if (typeof crypto !== "undefined") {
    if (typeof crypto.randomUUID === "function") {
      return crypto.randomUUID().replace(/-/g, "").slice(0, length)
    }
    if (typeof crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(Math.ceil(length / 2))
      crypto.getRandomValues(bytes)
      return Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
        .join("")
        .slice(0, length)
    }
  }
  return Math.random().toString(36).substring(2, 2 + length)
}

export function generatePublicId(documentType: string): string {
  const prefix = documentType === "INVOICE" ? "inv" : "quo"
  return `${prefix}_${generateRandomId(8)}`
}

