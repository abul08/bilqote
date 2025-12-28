import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import AdminPanel from "@/components/admin/AdminPanel"

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  // Check if user is admin
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_admin")
    .eq("user_id", user.id)
    .single()

  if (!profile?.is_admin) {
    redirect("/dashboard")
  }

  return <AdminPanel />
}

