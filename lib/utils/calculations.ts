import { QuoteData, Currency } from '@/types/database'

const USD_TO_MVR = 15.42

export function convertCurrency(amount: number, from: Currency, to: Currency): number {
  if (from === to) return amount
  if (from === 'USD' && to === 'MVR') return amount * USD_TO_MVR
  if (from === 'MVR' && to === 'USD') return amount / USD_TO_MVR
  return amount
}

export function calculateDocumentTotal(quoteData: QuoteData, currency: Currency): number {
  const { lineItems, taxRate, discountType, discountValue } = quoteData

  // Calculate subtotal from line items
  const subtotal = lineItems.reduce((sum, item) => sum + item.quantity * item.rate, 0)

  // Apply discount
  let discountedAmount = subtotal
  if (discountType === 'percentage') {
    discountedAmount = subtotal * (1 - discountValue / 100)
  } else if (discountType === 'fixed') {
    discountedAmount = Math.max(0, subtotal - discountValue)
  }

  // Apply tax
  const taxAmount = discountedAmount * (taxRate / 100)
  const total = discountedAmount + taxAmount

  return Math.round(total * 100) / 100 // Round to 2 decimal places
}

export function formatCurrency(amount: number, currency: Currency): string {
  let symbol = '$'
  if (currency === 'INR') {
    symbol = '₹'
  }
  return `${symbol}${amount.toFixed(2)}`
}

