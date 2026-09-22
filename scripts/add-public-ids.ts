/**
 * Script to add public_id to existing documents that don't have one
 * Run this after running the migration: supabase/migrations/004_add_public_id.sql
 * 
 * Usage: npx tsx scripts/add-public-ids.ts
 */

import { createClient } from '@supabase/supabase-js'
import crypto from 'crypto'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing environment variables')
  console.error('Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY)')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function addPublicIds() {
  console.log('Fetching documents without public_id...')
  
  // Get all documents without public_id
  const { data: documents, error } = await supabase
    .from('documents')
    .select('id, document_type')
    .is('public_id', null)

  if (error) {
    console.error('Error fetching documents:', error)
    return
  }

  if (!documents || documents.length === 0) {
    console.log('All documents already have public_id!')
    return
  }

  console.log(`Found ${documents.length} documents without public_id`)

  // Generate public_id for each document
  for (const doc of documents) {
    const docTypePrefix = doc.document_type === 'INVOICE' ? 'inv' : 'quo'
    const publicId = `${docTypePrefix}_${crypto.randomUUID().slice(0, 8)}`

    const { error: updateError } = await supabase
      .from('documents')
      .update({ public_id: publicId })
      .eq('id', doc.id)

    if (updateError) {
      console.error(`Error updating document ${doc.id}:`, updateError)
    } else {
      console.log(`✓ Added public_id ${publicId} to document ${doc.id}`)
    }
  }

  console.log('\nDone! All documents now have public_id.')
}

addPublicIds().catch(console.error)

