"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/components/ui/use-toast"
import { Trash2, Save, Search } from "lucide-react"
import Link from "next/link"

interface User {
  id: string
  email: string
  created_at: string
  profile: {
    is_admin: boolean
  }
}

export default function AdminPanel() {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [freeTierLimit, setFreeTierLimit] = useState("")
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    loadUsers()
    loadSettings()
  }, [])

  const loadUsers = async () => {
    try {
      const response = await fetch("/api/admin/users")
      if (!response.ok) {
        throw new Error("Failed to load users")
      }
      const { users } = await response.json()
      setUsers(users)
    } catch (error) {
      console.error("Error loading users:", error)
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load users",
      })
    } finally {
      setLoading(false)
    }
  }

  const loadSettings = async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "free_tier_limit")
      .single()

    if (data) {
      setFreeTierLimit(data.value)
    }
  }

  const toggleAdmin = async (userId: string, currentStatus: boolean) => {
    const supabase = createClient()
    const { error } = await supabase
      .from("profiles")
      .update({ is_admin: !currentStatus })
      .eq("user_id", userId)

    if (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update admin status",
      })
    } else {
      loadUsers()
      toast({
        variant: "default",
        title: "Success",
        description: "Admin status updated",
      })
    }
  }

  const deleteUser = async (userId: string) => {
    if (!confirm("Are you sure you want to delete this user? This will also delete all their documents.")) {
      return
    }

    try {
      const response = await fetch(`/api/admin/users?userId=${userId}`, {
        method: "DELETE"
      })

      if (!response.ok) {
        const { error } = await response.json()
        throw new Error(error || "Failed to delete user")
      }

      loadUsers()
      toast({
        variant: "success",
        title: "Success",
        description: "User deleted successfully",
      })
    } catch (err) {
      const error = err as Error
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to delete user",
      })
    }
  }

  const saveSettings = async () => {
    setSaving(true)

    const limit = parseInt(freeTierLimit)
    if (isNaN(limit) || limit < 1) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please enter a valid limit",
      })
      setSaving(false)
      return
    }

    const supabase = createClient()
    const { error } = await supabase
      .from("app_settings")
      .update({ value: freeTierLimit })
      .eq("key", "free_tier_limit")

    if (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update settings",
      })
    } else {
      toast({
        variant: "success",
        title: "Success",
        description: "Settings saved successfully",
      })
    }
    setSaving(false)
  }

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto p-4 md:p-6 lg:p-8 space-y-6">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold">Admin Panel</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-2">Manage users and application settings</p>
        </div>

        {/* App Settings */}
        <Card>
          <CardHeader>
            <CardTitle>App Settings</CardTitle>
            <CardDescription>Manage application-wide settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="free-tier-limit">Free Tier Document Limit</Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  id="free-tier-limit"
                  type="number"
                  min="1"
                  value={freeTierLimit}
                  onChange={(e) => setFreeTierLimit(e.target.value)}
                  className="flex-1"
                />
                <Button onClick={saveSettings} disabled={saving} className="w-full sm:w-auto">
                  <Save className="mr-2 h-4 w-4" />
                  Save
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* User Management */}
        <Card>
          <CardHeader>
            <CardTitle>User Management</CardTitle>
            <CardDescription>Manage all registered users</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-8"
                  placeholder="Search users by email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            {loading ? (
              <div className="text-center py-8">Loading users...</div>
            ) : (
              <div className="overflow-x-auto -mx-4 sm:mx-0">
                <div className="inline-block min-w-full align-middle px-4 sm:px-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Email</TableHead>
                      <TableHead>Admin</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground">
                          No users found
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredUsers.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell>{user.email}</TableCell>
                          <TableCell>
                            <Badge variant={user.profile.is_admin ? "default" : "secondary"}>
                              {user.profile.is_admin ? "Admin" : "User"}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(user.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col sm:flex-row gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => toggleAdmin(user.id, user.profile.is_admin)}
                                className="text-xs sm:text-sm"
                              >
                                <span className="hidden sm:inline">{user.profile.is_admin ? "Remove Admin" : "Make Admin"}</span>
                                <span className="sm:hidden">{user.profile.is_admin ? "Remove" : "Admin"}</span>
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => deleteUser(user.id)}
                                className="w-full sm:w-auto"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

