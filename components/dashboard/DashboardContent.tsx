"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Plus, FileText, DollarSign, TrendingUp, AlertCircle } from "lucide-react"
import { Document, DocumentStatus, DocumentType, Client } from "@/types/database"
import { formatCurrency } from "@/lib/utils/calculations"
import Link from "next/link"

interface DashboardStats {
  totalValue: number
  quoteConversionRate: number
  averageInvoiceValue: number
  documentCount: number
  limit: number
}

export default function DashboardContent({ userId }: { userId: string }) {
  const router = useRouter()
  const [documents, setDocuments] = useState<(Document & { clients: Client | null })[]>([])
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [sortField, setSortField] = useState<keyof Document | null>(null)
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc")
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    loadData()
    const checkAdmin = async () => {
      const supabase = createClient()
      const { data: profile } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("user_id", userId)
        .single()
      setIsAdmin(profile?.is_admin || false)
    }
    checkAdmin()
  }, [userId])

  const loadData = async () => {
    const supabase = createClient()
    
    // Load documents with clients
    const { data: docs, error: docsError } = await supabase
      .from("documents")
      .select("*, clients(name, organization)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })

    if (docsError) {
      console.error("Error loading documents:", docsError)
      return
    }

    setDocuments(docs || [])

    // Load app settings for limit
    const { data: settings } = await supabase
      .from("app_settings")
      .select("value")
      .eq("key", "free_tier_limit")
      .single()

    const limit = settings ? parseInt(settings.value) : 10

    // Calculate stats
    const sentDocs = docs?.filter(d => d.status === "SENT") || []
    const acceptedQuotes = docs?.filter(d => d.document_type === "QUOTATION" && d.status === "ACCEPTED") || []
    const sentQuotes = docs?.filter(d => d.document_type === "QUOTATION" && d.status === "SENT") || []
    const invoices = docs?.filter(d => d.document_type === "INVOICE") || []

    const totalValue = sentDocs.reduce((sum, doc) => sum + parseFloat(doc.total_amount.toString()), 0)
    const quoteConversionRate = sentQuotes.length > 0 
      ? (acceptedQuotes.length / sentQuotes.length) * 100 
      : 0
    const averageInvoiceValue = invoices.length > 0
      ? invoices.reduce((sum, doc) => sum + parseFloat(doc.total_amount.toString()), 0) / invoices.length
      : 0

    setStats({
      totalValue,
      quoteConversionRate,
      averageInvoiceValue,
      documentCount: docs?.length || 0,
      limit
    })
    setLoading(false)
  }

  const handleSort = (field: keyof Document) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const sortedDocuments = [...documents].sort((a, b) => {
    if (!sortField) return 0
    const aVal = a[sortField]
    const bVal = b[sortField]
    const modifier = sortDirection === "asc" ? 1 : -1
    
    // Handle null/undefined values
    if (aVal == null && bVal == null) return 0
    if (aVal == null) return 1 * modifier
    if (bVal == null) return -1 * modifier
    
    if (aVal < bVal) return -1 * modifier
    if (aVal > bVal) return 1 * modifier
    return 0
  })

  const getStatusBadge = (status: DocumentStatus) => {
    const variants: Record<DocumentStatus, "default" | "secondary" | "destructive" | "outline"> = {
      DRAFT: "outline",
      SENT: "default",
      ACCEPTED: "default",
      REJECTED: "destructive",
      PAID: "default",
      OVERDUE: "destructive"
    }
    return <Badge variant={variants[status]}>{status}</Badge>
  }

  const getTypeBadge = (type: DocumentType) => {
    return (
      <Badge variant={type === "QUOTATION" ? "secondary" : "default"}>
        {type}
      </Badge>
    )
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 md:p-6 lg:p-8">
        <div className="text-center">Loading...</div>
      </div>
    )
  }

  const isOverLimit = stats && stats.documentCount >= stats.limit

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto p-4 md:p-6 lg:p-8 space-y-6">

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Value Sent</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats ? formatCurrency(stats.totalValue, "USD") : "$0.00"}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Quote Conversion</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats ? `${stats.quoteConversionRate.toFixed(1)}%` : "0%"}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg Invoice Value</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats ? formatCurrency(stats.averageInvoiceValue, "USD") : "$0.00"}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Documents</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {stats ? `${stats.documentCount} / ${stats.limit}` : "0 / 10"}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Documents Table */}
        <Card>
          <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-2 sm:space-y-0 pb-2 gap-4">
            <div className="flex flex-col gap-2">
            <CardTitle className="text-xl sm:text-2xl">All Documents</CardTitle>
            <CardDescription className="text-sm">Manage your quotations and invoices</CardDescription>
            </div>
            <Link href="/create" className="w-full sm:w-auto">
              <Button variant="outline" size="sm" className="w-full sm:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                <span className="hidden sm:inline">New Document</span>
                <span className="sm:hidden">New</span>
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <div className="inline-block min-w-full align-middle px-4 sm:px-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort("document_type")}
                    >
                      Type
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort("status")}
                    >
                      Status
                    </TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort("total_amount")}
                    >
                      Amount
                    </TableHead>
                    <TableHead 
                      className="cursor-pointer"
                      onClick={() => handleSort("created_at")}
                    >
                      Created
                    </TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedDocuments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        No documents yet. Create your first document!
                      </TableCell>
                    </TableRow>
                  ) : (
                    sortedDocuments.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell>{getTypeBadge(doc.document_type)}</TableCell>
                        <TableCell>{getStatusBadge(doc.status)}</TableCell>
                        <TableCell>
                          {(doc as any).clients 
                            ? `${(doc as any).clients.name}${(doc as any).clients.organization ? ` (${(doc as any).clients.organization})` : ""}`
                            : "No Client"}
                        </TableCell>
                        <TableCell>{formatCurrency(parseFloat(doc.total_amount.toString()), doc.currency)}</TableCell>
                        <TableCell>
                          {new Date(doc.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Link href={`/${doc.document_type.toLowerCase()}/${doc.id}`}>
                            <Button variant="ghost" size="sm" className="text-xs sm:text-sm">View</Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

