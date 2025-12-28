"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/components/ui/use-toast"
import { Save } from "lucide-react"
import { extractInitials } from "@/lib/utils/documentNumber"

export default function SettingsPanel({ userId }: { userId: string }) {
  const [workspaceInitial, setWorkspaceInitial] = useState("")
  const [workspaceName, setWorkspaceName] = useState("")
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    loadSettings()
  }, [userId])

  const loadSettings = async () => {
    const supabase = createClient()
    const { data: profile } = await supabase
      .from("profiles")
      .select("workspace_initial")
      .eq("user_id", userId)
      .single()

    if (profile?.workspace_initial) {
      setWorkspaceInitial(profile.workspace_initial)
    }
  }

  const handleWorkspaceNameChange = (value: string) => {
    setWorkspaceName(value)
    // Auto-extract initials from workspace name
    if (value.trim()) {
      const initials = extractInitials(value)
      setWorkspaceInitial(initials)
    }
  }

  const handleSave = async () => {
    if (!workspaceInitial || workspaceInitial.length > 3) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Workspace initial must be 1-3 characters",
      })
      return
    }

    setLoading(true)

    const supabase = createClient()
    const { error } = await supabase
      .from("profiles")
      .update({ workspace_initial: workspaceInitial.toUpperCase() })
      .eq("user_id", userId)

    if (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save settings",
      })
    } else {
      toast({
        variant: "success",
        title: "Success",
        description: "Settings saved successfully",
      })
      setWorkspaceName("")
    }
    setLoading(false)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Workspace Settings</CardTitle>
        <CardDescription>
          Set your workspace initial for document numbering (e.g., ABC-Q-12345678)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="workspace-name">Workspace Name (Optional)</Label>
          <Input
            id="workspace-name"
            placeholder="e.g., My Company Name"
            value={workspaceName}
            onChange={(e) => handleWorkspaceNameChange(e.target.value)}
            maxLength={50}
          />
          <p className="text-sm text-muted-foreground">
            Enter your workspace name to auto-generate initials
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="workspace-initial">Workspace Initial (1-3 characters)</Label>
          <div className="flex gap-2">
            <Input
              id="workspace-initial"
              placeholder="e.g., ABC"
              value={workspaceInitial}
              onChange={(e) => {
                const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3)
                setWorkspaceInitial(value)
              }}
              maxLength={3}
              className="w-32"
            />
            <Button onClick={handleSave} disabled={loading || !workspaceInitial}>
              <Save className="mr-2 h-4 w-4" />
              {loading ? "Saving..." : "Save"}
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            This will be used in document numbers: {workspaceInitial || "ABC"}-Q-12345678
          </p>
        </div>
      </CardContent>
    </Card>
  )
}

