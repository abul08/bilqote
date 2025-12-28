import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import ProfileSettings from "@/components/profile/ProfileSettings"

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect("/login")
  }

  return <ProfileSettings userId={user.id} />
}

