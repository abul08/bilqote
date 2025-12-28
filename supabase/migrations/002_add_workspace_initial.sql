-- Add workspace_initial column to profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS workspace_initial TEXT;

