"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Combobox } from "@/components/ui/combobox"
import { useToast } from "@/components/ui/use-toast"
import { Plus, Trash2, Save } from "lucide-react"
import { DocumentType, Currency, QuoteData, LineItem, Client } from "@/types/database"
import { calculateDocumentTotal } from "@/lib/utils/calculations"
import { CurrencyDisplay } from "@/components/ui/CurrencyDisplay"
import { cn, generatePublicId } from "@/lib/utils"

export default function DocumentCreator({ userId }: { userId: string }) {
  const router = useRouter()
  const [documentType, setDocumentType] = useState<DocumentType>("QUOTATION")
  const [currency, setCurrency] = useState<Currency>("USD")
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const [newClient, setNewClient] = useState({ name: "", organization: "", phone: "", email: "" })
  const [saveClient, setSaveClient] = useState(false)
  const [lineItems, setLineItems] = useState<LineItem[]>([{ name: "", quantity: 1, rate: 0 }])
  const [taxRate, setTaxRate] = useState(0)
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage")
  const [discountValue, setDiscountValue] = useState(0)
  const [dueDate, setDueDate] = useState("")
  const [clients, setClients] = useState<Client[]>([])
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  const loadClients = useCallback(async () => {
    const supabase = createClient()
    const { data } = await supabase
      .from("clients")
      .select("*")
      .eq("user_id", userId)
      .order("name")

    if (data) {
      setClients(data)
    }
  }, [userId])

  useEffect(() => {
    const fetchClients = async () => {
      await loadClients()
    }
    fetchClients()
  }, [loadClients])

  const saveNewClientToDatabase = async () => {
    if (!newClient.name || !newClient.phone) {
      return null
    }

    const supabase = createClient()

    const { data: newClientData, error: clientError } = await supabase
      .from("clients")
      .insert({
        user_id: userId,
        name: newClient.name,
        organization: newClient.organization || null,
        phone: newClient.phone,
        email: newClient.email || null
      })
      .select()
      .single()

    if (clientError) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save client: " + clientError.message,
      })
      return null
    }

    // Refresh clients list
    await loadClients()

    return newClientData.id
  }

  const addLineItem = () => {
    setLineItems([...lineItems, { name: "", quantity: 1, rate: 0 }])
  }

  const removeLineItem = (index: number) => {
    setLineItems(lineItems.filter((_, i) => i !== index))
  }

  const updateLineItem = (index: number, field: keyof LineItem, value: string | number) => {
    const updated = [...lineItems]
    updated[index] = { ...updated[index], [field]: value }
    setLineItems(updated)
  }

  const quoteData: QuoteData = {
    lineItems,
    taxRate,
    discountType,
    discountValue
  }

  const totalAmount = calculateDocumentTotal(quoteData, currency)
  const subtotal = lineItems.reduce((sum, item) => sum + item.quantity * item.rate, 0)
  const discountedAmount = discountType === "percentage"
    ? subtotal * (1 - discountValue / 100)
    : Math.max(0, subtotal - discountValue)
  const taxAmount = discountedAmount * (taxRate / 100)

  const handleSave = async () => {
    setSaving(true)

    // Validation
    if (lineItems.some(item => !item.name || item.quantity <= 0 || item.rate < 0)) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please fill in all line items with valid values",
      })
      setSaving(false)
      return
    }

    if (documentType === "INVOICE" && !dueDate) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Due date is required for invoices",
      })
      setSaving(false)
      return
    }

    const supabase = createClient()

    // Create or select client
    let clientId = selectedClientId
    if (!clientId && (newClient.name || newClient.phone)) {
      if (!newClient.name || !newClient.phone) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Client name and phone number are required",
        })
        setSaving(false)
        return
      }

      // Save client if checkbox is checked
      if (saveClient) {
        const savedClientId = await saveNewClientToDatabase()
        if (savedClientId) {
          clientId = savedClientId
        } else {
          setSaving(false)
          return
        }
      } else {
        // Create temporary client for this document only
        const { data: newClientData, error: clientError } = await supabase
          .from("clients")
          .insert({
            user_id: userId,
            name: newClient.name,
            organization: newClient.organization || null,
            phone: newClient.phone,
            email: newClient.email || null
          })
          .select()
          .single()

        if (clientError) {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to create client: " + clientError.message,
          })
          setSaving(false)
          return
        }

        clientId = newClientData.id
      }
    }

    // Generate public_id for sharing
    const publicId = generatePublicId(documentType)

    // Save document
    const { data: document, error: docError } = await supabase
      .from("documents")
      .insert({
        user_id: userId,
        client_id: clientId,
        document_type: documentType,
        status: "DRAFT",
        currency,
        quote_data: quoteData,
        total_amount: totalAmount,
        due_date: documentType === "INVOICE" ? dueDate : null,
        public_id: publicId
      })
      .select()
      .single()

    if (docError) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to save document: " + docError.message,
      })
      setSaving(false)
      return
    }

    toast({
      variant: "success",
      title: "Success",
      description: `${documentType} created successfully!`,
    })
    
    // Ensure document is saved before redirecting
    if (!document || !document.id) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Document was created but ID is missing.",
      })
      setSaving(false)
      return
    }
    
    // Use full page navigation to ensure document is accessible
    window.location.href = `/${documentType.toLowerCase()}/${document.id}`
  }

  const clientOptions = clients.map(client => ({
    value: client.id,
    label: `${client.name}${client.organization ? ` (${client.organization})` : ""}`
  }))

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto p-4 md:p-6 lg:p-8 max-w-6xl">
        <div className="mb-4 sm:mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold">Create Document</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-2">Create a new quotation or invoice</p>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Document Type */}
            <Card>
              <CardHeader>
                <CardTitle>Document Type</CardTitle>
                <CardDescription>Select whether this is a quotation or invoice</CardDescription>
              </CardHeader>
              <CardContent className="flex gap-2">
                <RadioGroup value={documentType} onValueChange={(v) => setDocumentType(v as DocumentType)}>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="QUOTATION" id="quotation" />
                    <Label htmlFor="quotation" className="cursor-pointer">Quotation</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="INVOICE" id="invoice" />
                    <Label htmlFor="invoice" className="cursor-pointer">Invoice</Label>
                  </div>
                </RadioGroup>
              </CardContent>
            {/* Currency Selector */}
              <CardHeader className="pb-1 pt-4">
                <CardTitle>Currency</CardTitle>
              </CardHeader>
              <CardContent className="-mt-6">
                <div className="inline-flex items-center rounded-lg border bg-muted">
                  <button
                    type="button"
                    onClick={() => setCurrency("USD")}
                    className={cn(
                      "flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-all",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      currency === "USD"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    USD ($)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrency("MVR")}
                    className={cn(
                      "flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-all",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      currency === "MVR"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    MVR (<span className="font-faruma">$</span>)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrency("INR")}
                    className={cn(
                      "flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-all",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      currency === "INR"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    INR (₹)
                  </button>
                </div>
              </CardContent>
            </Card>


            {/* Client Selection */}
            <Card>
              <CardHeader>
                <CardTitle>Client</CardTitle>
                <CardDescription>Select an existing client or create a new one</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Combobox
                  options={clientOptions}
                  value={selectedClientId || ""}
                  onValueChange={(value) => {
                    setSelectedClientId(value)
                    setNewClient({ name: "", organization: "", phone: "", email: "" })
                    setSaveClient(false)
                  }}
                  placeholder="Select client..."
                />
                <div className="text-sm text-center text-muted-foreground">OR</div>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="client-name" className="pb-2">Client Name *</Label>
                    <Input
                      id="client-name"
                      value={newClient.name}
                      onChange={(e) => {
                        setNewClient({ ...newClient, name: e.target.value })
                        setSelectedClientId(null)
                      }}
                      placeholder="John Doe"
                    />
                  </div>
                  <div>
                    <Label htmlFor="client-phone-no" className="pb-2">Phone Number *</Label>
                    <Input
                      id="client-phone-no"
                      value={newClient.phone}
                      onChange={(e) => {
                        setNewClient({ ...newClient, phone: e.target.value })
                        setSelectedClientId(null)
                      }}
                      placeholder="+960 123 4567"
                    />
                  </div>
                  <div>
                    <Label htmlFor="client-organization" className="pb-2">Organization</Label>
                    <Input
                      id="client-organization"
                      value={newClient.organization}
                      onChange={(e) => setNewClient({ ...newClient, organization: e.target.value })}
                      placeholder="Company Name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="client-email" className="pb-2">Email</Label>
                    <Input
                      id="client-email"
                      type="email"
                      value={newClient.email}
                      onChange={(e) => {
                        setNewClient({ ...newClient, email: e.target.value })
                        setSelectedClientId(null)
                      }}
                      placeholder="client@example.com"
                    />
                  </div>
                  <div className="flex items-center space-x-2 pb-2">
                    <input
                      type="checkbox"
                      id="save-client"
                      checked={saveClient}
                      onChange={(e) => setSaveClient(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300"
                    />
                    <Label htmlFor="save-client" className="text-sm font-normal cursor-pointer">
                      Save this client for future use
                    </Label>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Due Date (Invoice only) */}
            {documentType === "INVOICE" && (
              <Card>
                <CardHeader>
                  <CardTitle>Due Date</CardTitle>
                </CardHeader>
                <CardContent>
                  <Input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    required
                  />
                </CardContent>
              </Card>
            )}

            {/* Line Items */}
            <Card>
              <CardHeader>
                <CardTitle>Line Items</CardTitle>
                <CardDescription>Add services or products</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Service/Product</TableHead>
                        <TableHead className="w-24">Quantity</TableHead>
                        <TableHead className="w-32">Rate</TableHead>
                        <TableHead className="w-32">Total</TableHead>
                        <TableHead className="w-12"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {lineItems.map((item, index) => {
                        const lineTotal = item.quantity * item.rate
                        return (
                          <TableRow key={index}>
                            <TableCell>
                              <Input
                                value={item.name}
                                onChange={(e) => updateLineItem(index, "name", e.target.value)}
                                placeholder="Service name"
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.quantity}
                                onChange={(e) => updateLineItem(index, "quantity", parseFloat(e.target.value) || 0)}
                              />
                            </TableCell>
                            <TableCell>
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                value={item.rate}
                                onChange={(e) => updateLineItem(index, "rate", parseFloat(e.target.value) || 0)}
                              />
                            </TableCell>
                            <TableCell>
                              <CurrencyDisplay amount={lineTotal} currency={currency} />
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeLineItem(index)}
                                disabled={lineItems.length === 1}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4"
                  onClick={addLineItem}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Line Item
                </Button>
              </CardContent>
            </Card>

            {/* Discount & Tax */}
            <Card>
              <CardHeader>
                <CardTitle>Discount & Tax</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Discount Type</Label>
                    <Select
                      value={discountType}
                      onValueChange={(v) => setDiscountType(v as "percentage" | "fixed")}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage">Percentage</SelectItem>
                        <SelectItem value="fixed">Fixed Amount</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Discount Value</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={discountValue}
                      onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                    />
                  </div>
                </div>
                <div>
                  <Label>Tax Rate (%)</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={taxRate}
                    onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-1">
            <Card className="sticky top-20">
              <CardHeader>
                <CardTitle>Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal:</span>
                    <CurrencyDisplay amount={subtotal} currency={currency} />
                  </div>
                  {discountValue > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Discount:</span>
                      {discountType === "percentage" ? (
                        <span>{discountValue}%</span>
                      ) : (
                        <CurrencyDisplay amount={discountValue} currency={currency} />
                      )}
                    </div>
                  )}
                  {discountValue > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">After Discount:</span>
                      <CurrencyDisplay amount={discountedAmount} currency={currency} />
                    </div>
                  )}
                  {taxRate > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Tax ({taxRate}%):</span>
                      <CurrencyDisplay amount={taxAmount} currency={currency} />
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-lg pt-2 border-t">
                    <span>Total:</span>
                    <CurrencyDisplay amount={totalAmount} currency={currency} />
                  </div>
                </div>
                <Button
                  className="w-full"
                  onClick={handleSave}
                  disabled={saving}
                >
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? "Saving..." : "Save Document"}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

