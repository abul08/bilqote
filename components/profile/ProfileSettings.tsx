"use client"

import { useState, useEffect, useRef } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"
import { Save, Upload, X } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

export default function ProfileSettings({ userId }: { userId: string }) {
  const [workspaceName, setWorkspaceName] = useState("")
  const [businessAddress, setBusinessAddress] = useState("")
  const [businessEmail, setBusinessEmail] = useState("")
  const [businessPhone, setBusinessPhone] = useState("")
  const [businessTin, setBusinessTin] = useState("")
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const { toast } = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadProfile()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  const loadProfile = async () => {
    const supabase = createClient()
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", userId)
      .single()

    if (profile) {
      setWorkspaceName(profile.workspace_name || "")
      setBusinessAddress(profile.business_address || "")
      setBusinessEmail(profile.business_email || "")
      setBusinessPhone(profile.business_phone || "")
      setBusinessTin(profile.business_tin || "")
      setLogoUrl(profile.logo_url)
    }
  }

  const handleWorkspaceNameChange = (value: string) => {
    setWorkspaceName(value)
  }


  const handleLogoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
      if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Please select an image file",
        })
        return
      }
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Image size must be less than 5MB",
        })
        return
      }
      setLogoFile(file)
      // Create preview
      const reader = new FileReader()
      reader.onloadend = () => {
        setLogoPreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleLogoUpload = async () => {
    if (!logoFile) return

    setUploadingLogo(true)

    try {
      const supabase = createClient()
      
      // Upload to Supabase Storage
      const fileExt = logoFile.name.split(".").pop()
      const fileName = `${userId}-${Date.now()}.${fileExt}`
      const filePath = `logos/${fileName}`

      const { error: uploadError } = await supabase.storage
        .from("logos")
        .upload(filePath, logoFile, {
          cacheControl: "3600",
          upsert: true
        })

      if (uploadError) {
        // Create bucket if it doesn't exist (first time)
        if (uploadError.message.includes("Bucket not found")) {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Storage bucket not configured. Please create a 'logos' bucket in Supabase Storage.",
          })
          setUploadingLogo(false)
          return
        }
        throw uploadError
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("logos")
        .getPublicUrl(filePath)

      // Update profile with logo URL
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ logo_url: publicUrl })
        .eq("user_id", userId)

      if (updateError) throw updateError

      setLogoUrl(publicUrl)
      setLogoFile(null)
      setLogoPreview(null)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
      toast({
        variant: "success",
        title: "Success",
        description: "Logo uploaded successfully",
      })
    } catch (err) {
      console.error("Logo upload error:", err)
      const error = err as Error
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to upload logo",
      })
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleRemoveLogo = async () => {
    if (!logoUrl) return

    setLoading(true)
    try {
      const supabase = createClient()
      
      // Extract file path from URL
      const urlParts = logoUrl.split("/logos/")
      if (urlParts.length > 1) {
        const fileName = urlParts[1].split("?")[0]
        await supabase.storage
          .from("logos")
          .remove([fileName])
      }

      // Update profile
      const { error } = await supabase
        .from("profiles")
        .update({ logo_url: null })
        .eq("user_id", userId)

      if (error) throw error

      setLogoUrl(null)
      setLogoFile(null)
      setLogoPreview(null)
      toast({
        variant: "success",
        title: "Success",
        description: "Logo removed successfully",
      })
    } catch {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to remove logo",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setLoading(true)

    try {
      const supabase = createClient()
      const { error } = await supabase
        .from("profiles")
        .update({
          workspace_name: workspaceName || null,
          business_address: businessAddress || null,
          business_email: businessEmail || null,
          business_phone: businessPhone || null,
          business_tin: businessTin || null,
        })
        .eq("user_id", userId)

      if (error) throw error

      toast({
        variant: "success",
        title: "Success",
        description: "Profile updated successfully",
      })
    } catch {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save profile",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto p-4 md:p-6 lg:p-8 max-w-4xl">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold">Workspace Profile</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-2">Manage your workspace settings and business details</p>
        </div>
        <div className="space-y-6">


          {/* Business Details */}
          <Card>
            <CardHeader>
              <CardTitle>Business Details</CardTitle>
              <CardDescription>
                Add your business information to include on documents
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="workspace-name">Business Name</Label>
                <Input
                  id="workspace-name"
                  placeholder="e.g., My Company Name"
                  value={workspaceName}
                  onChange={(e) => handleWorkspaceNameChange(e.target.value)}
                  maxLength={100}
                />
                <p className="text-sm text-muted-foreground">
                  Your business or workspace name
                </p>
              </div>
              {(logoUrl || logoPreview) && (
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="relative w-24 h-24 sm:w-32 sm:h-32 border rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800">
                    <Image
                      src={logoPreview || logoUrl || ""}
                      alt="Logo preview"
                      fill
                      className="object-contain"
                    />
                  </div>
                  {logoUrl && !logoPreview && (
                    <Button variant="outline" onClick={handleRemoveLogo} disabled={loading}>
                      <X className="mr-2 h-4 w-4" />
                      Remove Logo
                    </Button>
                  )}
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="logo-upload">Upload Logo</Label>
                <div className="flex gap-2">
                  <Input
                    id="logo-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleLogoSelect}
                    ref={fileInputRef}
                    className="cursor-pointer"
                  />
                  {logoFile && (
                    <Button onClick={handleLogoUpload} disabled={uploadingLogo}>
                      <Upload className="mr-2 h-4 w-4" />
                      {uploadingLogo ? "Uploading..." : "Upload"}
                    </Button>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">
                  Recommended: Square image, max 5MB. Formats: PNG, JPG, SVG
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="business-address">Business Address</Label>
                <Textarea
                  id="business-address"
                  placeholder="Street address, City, Country"
                  value={businessAddress}
                  onChange={(e) => setBusinessAddress(e.target.value)}
                  rows={3}
                  maxLength={500}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="business-email">Business Email</Label>
                  <Input
                    id="business-email"
                    type="email"
                    placeholder="business@example.com"
                    value={businessEmail}
                    onChange={(e) => setBusinessEmail(e.target.value)}
                    maxLength={255}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="business-phone">Business Phone</Label>
                  <Input
                    id="business-phone"
                    type="tel"
                    placeholder="+960 123-4567"
                    value={businessPhone}
                    onChange={(e) => setBusinessPhone(e.target.value)}
                    maxLength={50}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="business-tin">TIN (Tax Identification Number)</Label>
                <Input
                  id="business-tin"
                  placeholder="Tax ID or Registration Number"
                  value={businessTin}
                  onChange={(e) => setBusinessTin(e.target.value)}
                  maxLength={100}
                />
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button onClick={handleSave} disabled={loading} size="lg">
              <Save className="mr-2 h-4 w-4" />
              {loading ? "Saving..." : "Save All Changes"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

