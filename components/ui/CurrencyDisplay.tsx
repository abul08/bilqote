"use client"

import { Currency } from "@/types/database"
import { formatCurrency } from "@/lib/utils/calculations"

interface CurrencyDisplayProps {
  amount: number
  currency: Currency
  className?: string
}

export function CurrencyDisplay({ amount, currency, className = "" }: CurrencyDisplayProps) {
  const formatted = formatCurrency(amount, currency)
  
  if (currency === "MVR") {
    const symbol = "$"
    const numberPart = formatted.substring(1) // Everything after the $
    return (
      <span className={className}>
        <span className="font-faruma">{symbol}</span>
        {numberPart}
      </span>
    )
  }

  return <span className={className}>{formatted}</span>
}

