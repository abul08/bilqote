import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import DocumentCreator from "@/components/documents/DocumentCreator"

export default async function CreateDocumentPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  // Check quota
  const { data: settings } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "free_tier_limit")
    .single()

  const limit = settings ? parseInt(settings.value) : 10

  const { count } = await supabase
    .from("documents")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)

  if (count && count >= limit) {
    redirect("/dashboard")
  }

  return <DocumentCreator userId={user.id} />
}

