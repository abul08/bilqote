# Invoice Generator - SaaS Platform

A modern, fully-featured SaaS platform for generating and managing business documents (Quotations and Invoices) built with Next.js 15, ShadCN UI, and Supabase.

## Features

- ✅ **Authentication**: Email/password sign-up and login with Supabase Auth
- ✅ **Document Management**: Create, view, and manage Quotations and Invoices
- ✅ **Client Management**: Store and manage client information
- ✅ **Dynamic Line Items**: Add/remove line items with real-time calculations
- ✅ **Multi-Currency Support**: Toggle between USD ($), MVR ($), and INR (₹)
- ✅ **Quote-to-Invoice Conversion**: Convert accepted quotations to invoices
- ✅ **Status Tracking**: Track document status (DRAFT, SENT, ACCEPTED, REJECTED, PAID, OVERDUE)
- ✅ **PDF Export**: Download professional PDFs with branding
- ✅ **Public Sharing**: Share invoices/quotations via public links (no authentication required)
- ✅ **Print Support**: Print-friendly pages with optimized styling
- ✅ **Dashboard Analytics**: View key metrics and document statistics
- ✅ **Quota Enforcement**: Free tier limit enforcement
- ✅ **Admin Panel**: User management and app settings (admin only)
- ✅ **Row Level Security**: Complete data isolation with Supabase RLS

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **UI Components**: ShadCN UI
- **Styling**: Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, RLS, Storage)
- **PDF Generation**: jsPDF

## Prerequisites

- Node.js 18+ and npm
- Supabase account and project
- Google OAuth credentials (for Google sign-in - optional)

## Setup Instructions

### 1. Clone and Install

```bash
npm install
```

### 2. Environment Variables

Create a `.env.local` file in the root directory:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```


### 3. Google OAuth Setup (Optional)

To enable Google sign-in:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API
4. Go to "Credentials" → "Create Credentials" → "OAuth 2.0 Client ID"
5. Configure the OAuth consent screen if prompted
6. Set the application type to "Web application"
7. Add authorized redirect URIs:
   - `https://your-project-ref.supabase.co/auth/v1/callback`
   - For local development: `http://localhost:3000/auth/callback`
8. Copy the Client ID and Client Secret
9. In your Supabase dashboard:
   - Go to Authentication → Providers
   - Enable Google provider
   - Paste your Google Client ID and Client Secret
   - Save the changes

### 4. Database Setup

Run the migration file in your Supabase SQL editor:

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Copy and paste the contents of `supabase/migrations/001_initial_schema.sql`
4. Run the migration

This will create:
- `profiles` table with RLS policies
- `clients` table with RLS policies
- `documents` table with RLS policies
- `app_settings` table with RLS policies
- Automatic profile creation trigger

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
├── app/
│   ├── api/              # API routes (admin)
│   ├── admin/            # Admin panel
│   ├── dashboard/        # User dashboard
│   ├── login/            # Login page
│   ├── signup/           # Signup page
│   ├── quotation/[id]/   # Quotation view (public & private)
│   ├── invoice/[id]/     # Invoice view (public & private)
│   └── page.tsx          # Document creation page
├── components/
│   ├── admin/            # Admin panel components
│   ├── dashboard/        # Dashboard components
│   ├── documents/        # Document-related components
│   └── ui/               # ShadCN UI components
├── lib/
│   ├── supabase/         # Supabase client utilities
│   └── utils/            # Utility functions (calculations, PDF)
├── supabase/
│   └── migrations/       # Database migrations
└── types/
    └── database.ts       # TypeScript type definitions
```

## Key Features Explained

### Document Creation

- Select document type (Quotation or Invoice)
- Choose or create a client
- Add dynamic line items (service/product, quantity, rate)
- Configure discount (percentage or fixed) and tax rate
- Real-time calculation of totals
- Multi-currency support with conversion

### Document Workflow

1. **Create** → Document starts as DRAFT
2. **Send** → Status changes to SENT
3. **Client Action** → Client can ACCEPT or REJECT (quotations only)
4. **Convert** → Accepted quotations can be converted to invoices
5. **Payment** → Invoices can be marked as PAID

### Admin Panel

Accessible at `/admin` (admin users only):
- View all registered users
- Toggle admin status
- Delete users (cascades to documents)
- Update app settings (free tier limit)

## Security

- **Row Level Security (RLS)**: All user data is isolated
- **Middleware Protection**: Routes are protected by Next.js middleware
- **Admin Guard**: Admin routes check `is_admin` flag

## Customization

### Branding

Users can customize:
- Logo URL (stored in `profiles.logo_url`)
- Accent color (stored in `profiles.accent_color`)

These are used in PDF generation.

### Currency Conversion

USD to MVR conversion rate is hardcoded at `15.42` in:
- `lib/utils/calculations.ts`
- `components/documents/DocumentCreator.tsx`

Update these values to change the conversion rate.

## Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Environment Variables for Production

Ensure all environment variables are set in your deployment platform:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## License

MIT

## Support

For issues and questions, please open an issue on the repository.
