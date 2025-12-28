import { Document } from "@/types/database"

/**
 * Formats a document number with fixed prefixes
 * Format: {DOCUMENT_TYPE_PREFIX}{ID_SHORT}
 * Example: QT12345678 for quotations, INV12345678 for invoices
 */
export function formatDocumentNumber(document: Document): string {
  const docTypePrefix = document.document_type === "QUOTATION" ? "QT" : "INV"
  const idShort = document.id.slice(0, 8).toUpperCase()
  return `${docTypePrefix}${idShort}`
}

/**
 * Extracts initials from a workspace name
 * Takes the first letter of each word (up to 3 words)
 * Example: "My Company Name" -> "MCN"
 */
export function extractInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(word => word.length > 0)
  if (words.length === 0) return ""
  
  // Take first letter of each word, up to 3 words
  const initials = words.slice(0, 3).map(word => word[0].toUpperCase()).join("")
  return initials.slice(0, 3) // Ensure max 3 characters
}

