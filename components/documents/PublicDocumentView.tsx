"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Download, Printer, Loader2 } from "lucide-react"
import { Document, Client, Profile } from "@/types/database"
import { formatDocumentNumber } from "@/lib/utils/documentNumber"
import { CurrencyDisplay } from "@/components/ui/CurrencyDisplay"

interface DocumentWithClient extends Document {
  clients: Client | null
}

interface PublicDocumentViewProps {
  document: DocumentWithClient
  profile: Profile | null
}

export default function PublicDocumentView({ 
  document, 
  profile 
}: PublicDocumentViewProps) {
  const [downloading, setDownloading] = useState(false)

  const { lineItems, taxRate, discountType, discountValue } = document.quote_data
  const subtotal = lineItems.reduce((sum, item) => sum + item.quantity * item.rate, 0)
  const discountedAmount = discountType === "percentage"
    ? subtotal * (1 - discountValue / 100)
    : Math.max(0, subtotal - discountValue)
  const taxAmount = discountedAmount * (taxRate / 100)

  const handlePrint = () => {
    window.print()
  }

  const handleDownloadPDF = () => {
    setDownloading(true)
    window.location.href = `/api/pdf/${document.public_id}`
    // Reset after a delay (download should start by then)
    setTimeout(() => {
      setDownloading(false)
    }, 2000)
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Sticky header with actions - hidden when printing */}
      <header className="sticky top-0 bg-white dark:bg-gray-800 border-b z-10 shadow-sm print:hidden">
        <div className="container mx-auto px-4 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
            <div className="flex items-center gap-4">
              <h1 className="text-xl sm:text-2xl font-bold">
                {document.document_type === "QUOTATION" ? "Quotation" : "Invoice"}
              </h1>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleDownloadPDF}
                disabled={downloading}
                className="flex-1 sm:flex-initial"
              >
                {downloading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    <span className="hidden sm:inline">Downloading...</span>
                    <span className="sm:hidden">Loading...</span>
                  </>
                ) : (
                  <>
                    <Download className="mr-2 h-4 w-4" />
                    <span className="hidden sm:inline">Download PDF</span>
                    <span className="sm:hidden">PDF</span>
                  </>
                )}
              </Button>
              <Button variant="outline" size="sm" onClick={handlePrint} className="flex-1 sm:flex-initial">
                <Printer className="mr-2 h-4 w-4" />
                <span className="hidden sm:inline">Print</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto p-4 md:p-6 lg:p-8 max-w-4xl print:p-8">
        {/* Document Content */}
        <Card className="print:shadow-none print:border-0">
          <CardHeader className="print:pb-4">
            <CardTitle className="text-2xl">
              {document.document_type === "QUOTATION" ? "Quotation" : "Invoice"}
            </CardTitle>
            <CardDescription>
              {document.document_type} #{formatDocumentNumber(document)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Client Info */}
            {document.clients && (
              <div>
                <h3 className="font-semibold mb-2">Bill To:</h3>
                <div className="text-sm space-y-1">
                  <p><strong>Name:</strong> {document.clients.name}</p>
                  <p><strong>Phone:</strong> {document.clients.phone}</p>
                  {document.clients.organization && (
                    <p><strong>Organization:</strong> {document.clients.organization}</p>
                  )}
                  {document.clients.email && (
                    <p><strong>Email:</strong> {document.clients.email}</p>
                  )}
                </div>
              </div>
            )}

            {/* Due Date (Invoice only) */}
            {document.document_type === "INVOICE" && document.due_date && (
              <div>
                <h3 className="font-semibold mb-2">Due Date</h3>
                <p>{new Date(document.due_date).toLocaleDateString()}</p>
              </div>
            )}

            {/* Line Items */}
            <div>
              <h3 className="font-semibold mb-4">Line Items</h3>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Service/Product</th>
                      <th className="text-right p-2">Quantity</th>
                      <th className="text-right p-2">Rate</th>
                      <th className="text-right p-2">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((item, index) => {
                      const lineTotal = item.quantity * item.rate
                      return (
                        <tr key={index} className="border-b">
                          <td className="p-2">{item.name}</td>
                          <td className="text-right p-2">{item.quantity}</td>
                          <td className="text-right p-2">
                            <CurrencyDisplay amount={item.rate} currency={document.currency} />
                          </td>
                          <td className="text-right p-2">
                            <CurrencyDisplay amount={lineTotal} currency={document.currency} />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Summary */}
            <div className="border-t pt-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal:</span>
                <CurrencyDisplay amount={subtotal} currency={document.currency} />
              </div>
              {discountValue > 0 && (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Discount:</span>
                    {discountType === "percentage" ? (
                      <span>{discountValue}%</span>
                    ) : (
                      <CurrencyDisplay amount={discountValue} currency={document.currency} />
                    )}
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">After Discount:</span>
                    <CurrencyDisplay amount={discountedAmount} currency={document.currency} />
                  </div>
                </>
              )}
              {taxRate > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tax ({taxRate}%):</span>
                  <CurrencyDisplay amount={taxAmount} currency={document.currency} />
                </div>
              )}
              <div className="flex justify-between font-bold text-lg pt-2 border-t">
                <span>Total:</span>
                <CurrencyDisplay amount={parseFloat(document.total_amount.toString())} currency={document.currency} />
              </div>
            </div>

            {/* Created Date */}
            <div className="text-sm text-muted-foreground pt-4 border-t">
              Created: {new Date(document.created_at).toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

