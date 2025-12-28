import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import PublicDocumentView from "@/components/documents/PublicDocumentView"
import type { Metadata } from "next"

export const metadata: Metadata = {
  robots: 'noindex, nofollow',
}

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function PublicDocumentPage({
  params,
}: {
  params: Promise<{ publicId: string }>
}) {
  const { publicId } = await params
  
  const supabase = await createClient()
  
  // Fetch document by public_id (no authentication required)
  const { data: document, error } = await supabase
    .from("documents")
    .select("*, clients(*)")
    .eq("public_id", publicId)
    .single()

  if (error || !document) {
    notFound()
    return null
  }

  // Fetch profile for business details
  const { data: profile } = await supabase
    .from("profiles")
    .select("user_id, is_admin, workspace_initial, logo_url, accent_color, workspace_name, business_address, business_email, business_phone, business_tin")
    .eq("user_id", document.user_id)
    .single()

  return (
    <PublicDocumentView 
      document={document} 
      profile={profile}
    />
  )
}

