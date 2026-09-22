import jsPDF from "jspdf"
import { Document, Profile, Client, Currency } from "@/types/database"
import { formatCurrency } from "./calculations"
import { formatDocumentNumber } from "./documentNumber"

// Helper function to render currency with split fonts (symbol in Farumav1 for MVR, numbers in default)
function renderCurrencyWithSplitFont(
  doc: jsPDF,
  amount: number,
  currency: Currency,
  x: number,
  y: number,
  options?: { align?: "left" | "center" | "right"; fontSize?: number; bold?: boolean }
) {
  const fontSize = options?.fontSize || doc.getFontSize()
  const formatted = formatCurrency(amount, currency)
  const symbol = currency === "INR" ? "₹" : "$"
  const numberPart = formatted.substring(symbol.length) // Everything after the symbol
  
  // Set font size first
  doc.setFontSize(fontSize)
  const fontStyle = options?.bold ? "bold" : "normal"
  
  if (currency === "MVR") {
    // For MVR: symbol in Farumav1 (always normal), numbers in default font (with requested style)
    let symbolWidth = 0
    let numberWidth = 0
    
    // Calculate symbol width with Farumav1 font (always use normal for symbol)
    doc.setFontSize(fontSize)
    try {
      doc.setFont("faruma", "normal") // Always use normal for Farumav1 symbol
      symbolWidth = doc.getTextWidth(symbol)
    } catch (e) {
      // Font not loaded, use default
      doc.setFont("helvetica", "normal")
      symbolWidth = doc.getTextWidth(symbol)
    }
    
    // Calculate number width with default font (Helvetica, similar to Poppins)
    doc.setFont("helvetica", fontStyle)
    numberWidth = doc.getTextWidth(numberPart)
    
    if (options?.align === "right") {
      // Right align: calculate positions from right edge (x is the right edge)
      const totalWidth = symbolWidth + numberWidth
      const startX = x - totalWidth
      
      // Render symbol with Farumav1 font (always normal)
      doc.setFontSize(fontSize)
      try {
        doc.setFont("faruma", "normal") // Always normal for symbol
      } catch (e) {
        doc.setFont("helvetica", "normal")
      }
      doc.text(symbol, startX, y)
      
      // Render number with default font (Helvetica, similar to Poppins)
      doc.setFontSize(fontSize)
      doc.setFont("helvetica", fontStyle)
      doc.text(numberPart, startX + symbolWidth, y)
    } else {
      // Left align (default)
      doc.setFontSize(fontSize)
      try {
        doc.setFont("faruma", "normal") // Always normal for symbol
      } catch (e) {
        doc.setFont("helvetica", "normal")
      }
      doc.text(symbol, x, y)
      
      // Render number with default font (Helvetica, similar to Poppins)
      doc.setFontSize(fontSize)
      doc.setFont("helvetica", fontStyle)
      doc.text(numberPart, x + symbolWidth, y)
    }
  } else {
    // USD and INR: render everything with default font (Helvetica, similar to Poppins)
    doc.setFont("helvetica", fontStyle)
    doc.setFontSize(fontSize)
    if (options?.align === "right") {
      doc.text(formatted, x, y, { align: "right" })
    } else {
      doc.text(formatted, x, y)
    }
  }
}

export async function generatePDF(
  document: Document,
  profile: { 
    logo_url: string | null
    accent_color: string | null
    workspace_name: string | null
    business_address: string | null
    business_email: string | null
    business_phone: string | null
    business_tin: string | null
  } | null,
  client: Client | null
): Promise<ArrayBuffer> {
  try {
    const doc = new jsPDF()
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()
    const margin = 20
    let yPos = margin

    // Note: jsPDF uses Helvetica as default font, which is very similar to Poppins
    // Both are clean sans-serif fonts. The web app uses Poppins via layout.tsx
    // For PDFs, we'll use Helvetica (default) which provides excellent readability

    // Load Farumav1 font for MVR currency if needed
    if (document.currency === "MVR") {
    try {
      let fontBase64: string
      
      // Check if we're in a browser or server environment
      if (typeof window !== 'undefined') {
        // Browser: fetch from public folder
        const fontResponse = await fetch("/Farumav1.ttf")
        if (!fontResponse.ok) {
          throw new Error(`Failed to fetch font: ${fontResponse.status}`)
        }
        const fontBlob = await fontResponse.blob()
        const fontArrayBuffer = await fontBlob.arrayBuffer()
        fontBase64 = btoa(String.fromCharCode(...new Uint8Array(fontArrayBuffer)))
      } else {
        // Server: read from filesystem
        try {
          const fs = require('fs')
          const path = require('path')
          const fontPath = path.join(process.cwd(), 'public', 'Farumav1.ttf')
          
          if (fs.existsSync && fs.existsSync(fontPath)) {
            const fontBuffer = fs.readFileSync(fontPath)
            fontBase64 = fontBuffer.toString('base64')
          } else {
            console.warn(`Font file not found at: ${fontPath}, continuing without Farumav1 font`)
            fontBase64 = ''
          }
        } catch (fsError: any) {
          console.warn("File system error loading font:", fsError?.message || fsError)
          // Don't throw - continue without the font
          fontBase64 = ''
        }
      }
      
      // Add font to jsPDF only if we successfully loaded it
      if (fontBase64 && fontBase64.length > 0) {
        try {
          doc.addFileToVFS("Farumav1.ttf", fontBase64)
          doc.addFont("Farumav1.ttf", "faruma", "normal")
        } catch (fontError) {
          console.warn("Failed to add font to jsPDF:", fontError)
          // Continue without font - not critical
        }
      }
    } catch (error) {
      console.warn("Failed to load Farumav1 font for PDF:", error)
      // Don't throw - continue without the font, PDF will use default font
    }
    }

    // Colors
    const accentColor = profile?.accent_color || "#3b82f6"
    const textColor = "#1f2937"

    // Header with logo and business info
    const headerStartY = yPos
    let logoHeight = 0
    
    if (profile?.logo_url) {
      try {
        // Fetch image - works in both browser and server contexts
        const response = await fetch(profile.logo_url)
        if (!response.ok) {
          throw new Error(`Failed to fetch logo: ${response.status}`)
        }
        
        const arrayBuffer = await response.arrayBuffer()
        const base64 = Buffer.from(arrayBuffer).toString('base64')
        const imgData = `data:${response.headers.get('content-type') || 'image/png'};base64,${base64}`
        
        const imgWidth = 50
        // Estimate height (assume square logo, adjust if needed)
        logoHeight = imgWidth
        doc.addImage(imgData, "PNG", margin, yPos, imgWidth, logoHeight)
      } catch (error) {
        console.warn("Failed to load logo:", error)
        // Continue without logo
      }
    }

    // Business details on the right side of header
    const businessInfoX = pageWidth - margin
    let businessInfoY = headerStartY
    
    if (profile?.workspace_name) {
      doc.setFontSize(16)
      doc.setFont("helvetica", "bold")
      doc.text(profile.workspace_name, businessInfoX, businessInfoY, { align: "right" })
      businessInfoY += 7
    }
    
    doc.setFontSize(10)
    doc.setFont("helvetica", "normal")
    
    if (profile?.business_address) {
      const addressLines = profile.business_address.split("\n")
      addressLines.forEach((line) => {
        if (line.trim()) {
          doc.text(line.trim(), businessInfoX, businessInfoY, { align: "right" })
          businessInfoY += 5
        }
      })
    }
    
    if (profile?.business_email) {
      doc.text(`Email: ${profile.business_email}`, businessInfoX, businessInfoY, { align: "right" })
      businessInfoY += 5
    }
    
    if (profile?.business_phone) {
      doc.text(`Phone: ${profile.business_phone}`, businessInfoX, businessInfoY, { align: "right" })
      businessInfoY += 5
    }
    
    if (profile?.business_tin) {
      doc.text(`TIN: ${profile.business_tin}`, businessInfoX, businessInfoY, { align: "right" })
      businessInfoY += 5
    }

    // Set yPos to the lower of logo bottom or business info bottom
    yPos = Math.max(headerStartY + logoHeight, businessInfoY) + 15

    // Document Type and Number
    doc.setFontSize(24)
    doc.setTextColor(accentColor)
    doc.setFont("helvetica", "bold")
    doc.text(document.document_type, pageWidth - margin, yPos, { align: "right" })
    yPos += 10

    doc.setFontSize(12)
    doc.setTextColor(textColor)
    doc.setFont("helvetica", "normal")
    const docNumber = formatDocumentNumber(document)
    doc.text(`#${docNumber}`, pageWidth - margin, yPos, { align: "right" })
    yPos += 15

    // Client Information
    if (client) {
      doc.setFontSize(14)
      doc.setFont("helvetica", "bold")
      doc.text("Bill To:", margin, yPos)
      yPos += 7
      doc.setFontSize(11)
      doc.setFont("helvetica", "normal")
      doc.text(client.name, margin, yPos)
      yPos += 5
      doc.text(`Phone: ${client.phone}`, margin, yPos)
      yPos += 5
      if (client.organization) {
        doc.text(client.organization, margin, yPos)
        yPos += 5
      }
      if (client.email) {
        doc.text(`Email: ${client.email}`, margin, yPos)
        yPos += 5
      }
      yPos += 10
    }

    // Due Date (for invoices)
    if (document.document_type === "INVOICE" && document.due_date) {
      doc.setFontSize(11)
      doc.setFont("helvetica", "normal")
      doc.text(`Due Date: ${new Date(document.due_date).toLocaleDateString()}`, margin, yPos)
      yPos += 10
    }

    // Line Items Table
    yPos += 5
    const tableStartY = yPos
    const colWidths = [80, 30, 30, 30]
    const colX = [margin, margin + colWidths[0], margin + colWidths[0] + colWidths[1], margin + colWidths[0] + colWidths[1] + colWidths[2]]

    // Table Header
    doc.setFillColor(accentColor)
    doc.rect(margin, yPos, pageWidth - 2 * margin, 8, "F")
    doc.setTextColor("#ffffff")
    doc.setFontSize(10)
    doc.setFont("helvetica", "bold")
    doc.text("Service/Product", colX[0] + 2, yPos + 6)
    doc.text("Qty", colX[1] + 2, yPos + 6)
    doc.text("Rate", colX[2] + colWidths[2] - 2, yPos + 6, { align: "right" })
    doc.text("Total", colX[3] + colWidths[3] - 2, yPos + 6, { align: "right" })
    yPos += 8

    // Table Rows
    doc.setTextColor(textColor)
    const { lineItems } = document.quote_data
    lineItems.forEach((item) => {
      if (yPos > pageHeight - 40) {
        doc.addPage()
        yPos = margin
      }
      const lineTotal = item.quantity * item.rate

      doc.setFontSize(10)
      doc.setFont("helvetica", "normal")
      doc.text(item.name.substring(0, 35), colX[0] + 2, yPos + 5)
      doc.text(item.quantity.toString(), colX[1] + 2, yPos + 5)
      
      // Render currency with split fonts (symbol in Farumav1 for MVR, numbers in Poppins)
      // Right-align Rate and Total columns
      renderCurrencyWithSplitFont(doc, item.rate, document.currency, colX[2] + colWidths[2] - 2, yPos + 5, { align: "right", fontSize: 10 })
      renderCurrencyWithSplitFont(doc, lineTotal, document.currency, colX[3] + colWidths[3] - 2, yPos + 5, { align: "right", fontSize: 10 })
      yPos += 7
    })

    // Summary
    yPos += 5
    const subtotal = lineItems.reduce((sum, item) => sum + item.quantity * item.rate, 0)
    const { discountType, discountValue, taxRate } = document.quote_data
    const discountedAmount = discountType === "percentage"
      ? subtotal * (1 - discountValue / 100)
      : Math.max(0, subtotal - discountValue)
    const taxAmount = discountedAmount * (taxRate / 100)

    const summaryX = pageWidth - margin - 60
    doc.setFontSize(10)
    doc.setFont("helvetica", "normal")
    doc.text("Subtotal:", summaryX, yPos)
    renderCurrencyWithSplitFont(doc, subtotal, document.currency, pageWidth - margin, yPos, { align: "right", fontSize: 10 })
    yPos += 6

    if (discountValue > 0) {
      doc.setFont("helvetica", "normal")
      doc.text("Discount:", summaryX, yPos)
      if (discountType === "percentage") {
        doc.text(`${discountValue}%`, pageWidth - margin, yPos, { align: "right" })
      } else {
        renderCurrencyWithSplitFont(doc, discountValue, document.currency, pageWidth - margin, yPos, { align: "right", fontSize: 10 })
      }
      yPos += 6

      doc.setFont("helvetica", "normal")
      doc.text("After Discount:", summaryX, yPos)
      renderCurrencyWithSplitFont(doc, discountedAmount, document.currency, pageWidth - margin, yPos, { align: "right", fontSize: 10 })
      yPos += 6
    }

    if (taxRate > 0) {
      doc.setFont("helvetica", "normal")
      doc.text(`Tax (${taxRate}%):`, summaryX, yPos)
      renderCurrencyWithSplitFont(doc, taxAmount, document.currency, pageWidth - margin, yPos, { align: "right", fontSize: 10 })
      yPos += 6
    }

    // Total
    doc.setFontSize(14)
    doc.setFont("helvetica", "bold")
    doc.text("Total:", summaryX, yPos + 3)
    // Reset font before rendering currency to ensure proper font switching
    doc.setFont("helvetica", "normal")
    renderCurrencyWithSplitFont(doc, parseFloat(document.total_amount.toString()), document.currency, pageWidth - margin, yPos + 3, { align: "right", fontSize: 14, bold: true })
    doc.setFont("helvetica", "normal")

    // Footer
    const footerY = pageHeight - 15
    doc.setFontSize(8)
    doc.setFont("helvetica", "normal")
    doc.setTextColor("#6b7280")
    doc.text(
      `Generated on ${new Date().toLocaleDateString()}`,
      pageWidth / 2,
      footerY,
      { align: "center" }
    )

    // Return PDF as buffer
    return doc.output('arraybuffer')
  } catch (error) {
    console.error("PDF generation error:", error)
    throw new Error(`Failed to generate PDF: ${error instanceof Error ? error.message : String(error)}`)
  }
}

// Generate PDF and save to file (for download)
export async function generatePDFForDownload(
  doc: Document,
  profile: { 
    logo_url: string | null
    accent_color: string | null
    workspace_name: string | null
    business_address: string | null
    business_email: string | null
    business_phone: string | null
    business_tin: string | null
  } | null,
  client: Client | null
) {
  // Ensure we're in a browser environment
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error("generatePDFForDownload can only be called in a browser environment")
  }
  
  const pdfBuffer = await generatePDF(doc, profile, client)
  const docNumber = formatDocumentNumber(doc)
  
  // Convert arraybuffer to blob and trigger download
  const blob = new Blob([pdfBuffer], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${doc.document_type.toLowerCase()}-${docNumber}.pdf`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

