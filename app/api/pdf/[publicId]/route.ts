import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { generatePDF } from "@/lib/utils/pdf"
import { formatDocumentNumber } from "@/lib/utils/documentNumber"

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ publicId: string }> }
) {
  try {
    const { publicId } = await params
    
    const supabase = await createClient()
    
    // Fetch document by public_id (no authentication required)
    const { data: document, error: docError } = await supabase
      .from("documents")
      .select("*, clients(*)")
      .eq("public_id", publicId)
      .single()

    if (docError || !document) {
      return NextResponse.json({ error: "Document not found" }, { status: 404 })
    }

    // Fetch profile for business details
    const { data: profile } = await supabase
      .from("profiles")
      .select("logo_url, accent_color, workspace_name, business_address, business_email, business_phone, business_tin")
      .eq("user_id", document.user_id)
      .single()

    // Generate PDF
    const pdfBuffer = await generatePDF(document, profile, document.clients)
    const docNumber = formatDocumentNumber(document)
    
    // Return PDF as response
    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${document.document_type.toLowerCase()}-${docNumber}.pdf"`,
      },
    })
  } catch (error) {
    console.error("PDF generation error:", error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : "Failed to generate PDF" 
    }, { status: 500 })
  }
}

