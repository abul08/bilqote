"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { 
  Download, 
  CheckCircle2, 
  FileText,
  Share2,
  Check,
  ArrowLeft
} from "lucide-react"
import { Document, DocumentStatus, Client } from "@/types/database"
import { formatDocumentNumber } from "@/lib/utils/documentNumber"
import { CurrencyDisplay } from "@/components/ui/CurrencyDisplay"
import { generatePDFForDownload } from "@/lib/utils/pdf"

interface DocumentWithClient extends Document {
  clients: Client | null
}

export default function DocumentView({ 
  document, 
  isOwner 
}: { 
  document: DocumentWithClient
  isOwner: boolean 
}) {
  const router = useRouter()
  const [status, setStatus] = useState<DocumentStatus>(document.status)
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()
  const [shareLinkCopied, setShareLinkCopied] = useState(false)

  const updateStatus = async (newStatus: DocumentStatus) => {
    if (!isOwner) return

    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase
      .from("documents")
      .update({ status: newStatus })
      .eq("id", document.id)

    if (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update status",
      })
    } else {
      setStatus(newStatus)
      toast({
        variant: "success",
        title: "Success",
        description: "Status updated successfully",
      })
    }
    setLoading(false)
  }

  const handleConvertToInvoice = async () => {
    if (!isOwner || document.document_type !== "QUOTATION") return

    setLoading(true)
    const supabase = createClient()
    
    // Create invoice from quotation
    const { data: invoice, error } = await supabase
      .from("documents")
      .insert({
        user_id: document.user_id,
        client_id: document.client_id,
        document_type: "INVOICE",
        status: "DRAFT",
        currency: document.currency,
        quote_data: document.quote_data,
        total_amount: document.total_amount,
        parent_quote_id: document.id,
        due_date: null // User will need to set this
      })
      .select()
      .single()

    if (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to convert to invoice",
      })
      setLoading(false)
      return
    }

    router.push(`/invoice/${invoice.id}`)
    router.refresh()
  }

  const handleAccept = async () => {
    if (document.document_type !== "QUOTATION") return

    const supabase = createClient()
    const { error } = await supabase
      .from("documents")
      .update({ status: "ACCEPTED" })
      .eq("id", document.id)

    if (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to accept document",
      })
    } else {
      setStatus("ACCEPTED")
      toast({
        variant: "success",
        title: "Success",
        description: "Document accepted!",
      })
    }
  }

  const handleDownloadPDF = async () => {
    if (!isOwner) return

    setLoading(true)
    try {
      const supabase = createClient()
      const { data: profile } = await supabase
        .from("profiles")
        .select("logo_url, accent_color, workspace_name, business_address, business_email, business_phone, business_tin")
        .eq("user_id", document.user_id)
        .single()

      await generatePDFForDownload(document, profile, document.clients)
      
      toast({
        variant: "success",
        title: "Success",
        description: "PDF downloaded successfully!",
      })
    } catch (error) {
      console.error("PDF generation error:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to generate PDF",
      })
    }
    setLoading(false)
  }

  const handleCopyShareLink = async () => {
    if (!document.public_id) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Public link not available. Please ensure the document has a public ID.",
      })
      return
    }

    const shareUrl = `${window.location.origin}/i/${document.public_id}`
    
    try {
      await navigator.clipboard.writeText(shareUrl)
      setShareLinkCopied(true)
      toast({
        variant: "success",
        title: "Success",
        description: "Share link copied to clipboard!",
      })
      setTimeout(() => setShareLinkCopied(false), 2000)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to copy link to clipboard",
      })
    }
  }

  const { lineItems, taxRate, discountType, discountValue } = document.quote_data
  const subtotal = lineItems.reduce((sum, item) => sum + item.quantity * item.rate, 0)
  const discountedAmount = discountType === "percentage"
    ? subtotal * (1 - discountValue / 100)
    : Math.max(0, subtotal - discountValue)
  const taxAmount = discountedAmount * (taxRate / 100)

  const getStatusBadge = (status: DocumentStatus) => {
    const variants: Record<DocumentStatus, "default" | "secondary" | "destructive" | "outline"> = {
      DRAFT: "outline",
      SENT: "default",
      ACCEPTED: "default",
      REJECTED: "destructive",
      PAID: "default",
      OVERDUE: "destructive"
    }
    return <Badge variant={variants[status]}>{status}</Badge>
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b">
        <div className="container mx-auto px-4 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4 w-full sm:w-auto">
              {isOwner && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => router.push("/dashboard")}
                  className="text-xs sm:text-sm"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  <span className="hidden sm:inline">Dashboard</span>
                  <span className="sm:hidden">Back</span>
                </Button>
              )}
              <div className="flex items-center gap-2 sm:gap-4">
                <h1 className="text-xl sm:text-2xl font-bold">
                  {document.document_type === "QUOTATION" ? "Quotation" : "Invoice"}
                </h1>
                {getStatusBadge(status)}
              </div>
            </div>
            {isOwner && (
              <div className="flex gap-2 w-full sm:w-auto">
                <Button variant="outline" size="sm" onClick={handleDownloadPDF} className="flex-1 sm:flex-initial">
                  <Download className="mr-2 h-4 w-4" />
                  <span className="hidden sm:inline">PDF</span>
                </Button>
                {document.public_id && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={handleCopyShareLink}
                    disabled={shareLinkCopied}
                    className="flex-1 sm:flex-initial"
                  >
                    {shareLinkCopied ? (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        <span className="hidden sm:inline">Copied</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="mr-2 h-4 w-4" />
                        <span className="hidden sm:inline">Share</span>
                      </>
                    )}
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="container mx-auto p-4 md:p-6 lg:p-8 max-w-4xl">

        {/* Document Actions (Owner only) */}
        {isOwner && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Document Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Select value={status} onValueChange={(v) => updateStatus(v as DocumentStatus)} disabled={loading}>
                  <SelectTrigger className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">DRAFT</SelectItem>
                    <SelectItem value="SENT">SENT</SelectItem>
                    <SelectItem value="ACCEPTED">ACCEPTED</SelectItem>
                    <SelectItem value="REJECTED">REJECTED</SelectItem>
                    <SelectItem value="PAID">PAID</SelectItem>
                    <SelectItem value="OVERDUE">OVERDUE</SelectItem>
                  </SelectContent>
                </Select>
                {document.document_type === "QUOTATION" && status === "ACCEPTED" && (
                  <Button onClick={handleConvertToInvoice} disabled={loading}>
                    <FileText className="mr-2 h-4 w-4" />
                    Convert to Invoice
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Client Acceptance (Public view) */}
        {!isOwner && document.document_type === "QUOTATION" && status === "SENT" && (
          <Card className="mb-6">
            <CardContent className="pt-6">
              <Button onClick={handleAccept} className="w-full">
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Accept Quotation
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Document Content */}
        <Card>
          <CardHeader>
            <CardTitle>Document Details</CardTitle>
            <CardDescription>
              {document.document_type} #{formatDocumentNumber(document)}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Client Info */}
            {document.clients && (
              <div>
                <h3 className="font-semibold mb-2">Client Information</h3>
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

