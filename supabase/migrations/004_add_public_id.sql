-- Add public_id column to documents table
ALTER TABLE documents ADD COLUMN IF NOT EXISTS public_id TEXT UNIQUE;

-- Create index for public_id lookups
CREATE INDEX IF NOT EXISTS idx_documents_public_id ON documents(public_id);

-- Add RLS policy to allow public access to documents by public_id
CREATE POLICY "Public can view documents by public_id"
  ON documents FOR SELECT
  TO anon, authenticated
  USING (public_id IS NOT NULL);

