import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const next = requestUrl.searchParams.get('next') ?? '/dashboard'

  if (code) {
    const supabase = await createClient()
    
    // Exchange the code for a session
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      // Redirect to the dashboard after successful verification
      return NextResponse.redirect(new URL(next, requestUrl.origin))
    }
  }

  // If there's an error or missing code, redirect to login with error
  return NextResponse.redirect(new URL('/login?error=verification_failed', requestUrl.origin))
}

