import { notFound, redirect } from "next/navigation"
import { unstable_noStore as noStore } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import DocumentView from "@/components/documents/DocumentView"

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function QuotationPage({ params }: { params: Promise<{ id: string }> }) {
  noStore()
  
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Require authentication
  if (!user) {
    redirect("/login")
    return null
  }

  // Fetch document
  const result = await supabase
    .from("documents")
    .select("*, clients(*)")
    .eq("id", id)
    .single()
  
  if (result.error) {
    // Check if it's a "not found" error or wrong type
    if (result.error.code === "PGRST116") {
      notFound()
      return null
    }
    // Try to fetch without type filter to check if document exists with different type
    const checkResult = await supabase
      .from("documents")
      .select("id, document_type")
      .eq("id", id)
      .maybeSingle()
    
    if (checkResult.data && checkResult.data.document_type !== "QUOTATION") {
      redirect(`/${checkResult.data.document_type.toLowerCase()}/${id}`)
      return null
    }
    notFound()
    return null
  }
  
  if (!result.data) {
    notFound()
    return null
  }
  
  // If document exists but is wrong type, redirect to correct route
  if (result.data.document_type !== "QUOTATION") {
    redirect(`/${result.data.document_type.toLowerCase()}/${id}`)
    return null
  }
  
  const document = result.data
  
  // Check if user owns this document
  const isOwner = Boolean(document.user_id === user.id)
  if (!isOwner) {
    redirect("/dashboard")
    return null
  }

  return <DocumentView document={document} isOwner={isOwner} />
}

