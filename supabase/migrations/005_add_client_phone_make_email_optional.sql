-- Add phone field to clients table (nullable first to handle existing records)
ALTER TABLE clients ADD COLUMN IF NOT EXISTS phone TEXT;

-- Update existing records to have empty string for phone
UPDATE clients SET phone = '' WHERE phone IS NULL;

-- Now make phone NOT NULL
ALTER TABLE clients ALTER COLUMN phone SET NOT NULL;

-- Make email optional
ALTER TABLE clients ALTER COLUMN email DROP NOT NULL;

