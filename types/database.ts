export type DocumentType = 'QUOTATION' | 'INVOICE'
export type DocumentStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED' | 'PAID' | 'OVERDUE'
export type Currency = 'USD' | 'MVR' | 'INR'

export interface LineItem {
  name: string
  quantity: number
  rate: number
}

export interface QuoteData {
  lineItems: LineItem[]
  taxRate: number
  discountType: 'percentage' | 'fixed'
  discountValue: number
}

export interface Profile {
  user_id: string
  is_admin: boolean
  logo_url: string | null
  accent_color: string | null
  workspace_initial: string | null
  workspace_name: string | null
  business_address: string | null
  business_email: string | null
  business_phone: string | null
  business_tin: string | null
}

export interface Client {
  id: string
  user_id: string
  name: string
  organization: string | null
  phone: string
  email: string | null
  created_at?: string
}

export interface Document {
  id: string
  user_id: string
  client_id: string | null
  document_type: DocumentType
  status: DocumentStatus
  currency: Currency
  quote_data: QuoteData
  total_amount: number
  due_date: string | null
  parent_quote_id: string | null
  public_id: string | null
  created_at: string
}

export interface AppSetting {
  key: string
  value: string
}

