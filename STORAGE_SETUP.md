# Supabase Storage Setup

To enable logo uploads, you need to create a storage bucket in Supabase:

## Steps:

1. Go to your Supabase project dashboard
2. Navigate to **Storage** in the sidebar
3. Click **New bucket**
4. Name the bucket: `logos`
5. Make it **Public** (so logos can be accessed in PDFs)
6. Click **Create bucket**

## Storage Policies

After creating the bucket, you need to set up Row Level Security policies:

1. Go to **Storage** > **Policies** > `logos` bucket
2. Add the following policies:

### Policy 1: Allow authenticated users to upload
- Policy name: `Users can upload their own logos`
- Allowed operation: `INSERT`
- Policy definition:
```sql
(bucket_id = 'logos'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])
```

### Policy 2: Allow authenticated users to update their logos
- Policy name: `Users can update their own logos`
- Allowed operation: `UPDATE`
- Policy definition:
```sql
(bucket_id = 'logos'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])
```

### Policy 3: Allow authenticated users to delete their own logos
- Policy name: `Users can delete their own logos`
- Allowed operation: `DELETE`
- Policy definition:
```sql
(bucket_id = 'logos'::text) AND ((auth.uid())::text = (storage.foldername(name))[1])
```

### Policy 4: Allow public read access
- Policy name: `Public can read logos`
- Allowed operation: `SELECT`
- Policy definition:
```sql
bucket_id = 'logos'::text
```

## Alternative: Simplified Policy

If you want a simpler setup, you can use:

```sql
-- Allow authenticated users full access to their own files
CREATE POLICY "Users can manage their own logos"
ON storage.objects
FOR ALL
USING (bucket_id = 'logos' AND auth.uid()::text = (storage.foldername(name))[1])
WITH CHECK (bucket_id = 'logos' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow public read access
CREATE POLICY "Public can read logos"
ON storage.objects
FOR SELECT
USING (bucket_id = 'logos');
```

Note: The file naming convention uses `{userId}-{timestamp}.{ext}` format, so the folder structure matches the user ID.

