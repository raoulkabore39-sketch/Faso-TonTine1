/*
# FasoTontine - Admin Role System

## Overview
Adds admin role support to the profiles table, an admin setup flag to track
whether the one-time admin creation page has been used, and default premium
beneficiary accounts.

## Modified Tables
1. **profiles** - Added `role` column (text, default 'user') to track user/admin role.
   - The role column is NOT writable by regular users (RLS prevents updates to it).
   - Only the system (via the admin setup flow) can set role='admin'.

2. **admin_settings** - Added default premium beneficiary accounts:
   - Orange Money: +226 57376272
   - Moov Money: +226 61114297

## Security
- RLS on profiles: users can only update their own non-role fields. The `role`
  column is protected — users cannot change their own role or anyone else's.
- The admin setup page checks `admin_settings` for an `admin_setup_complete` flag.
  Once set to 'true', the setup page is permanently disabled.
- admin_settings can be read by any authenticated user but only updated by admin.
*/

-- Add role column to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'user';

-- Update the profiles UPDATE policy to prevent users from changing their role
-- Users can update everything EXCEPT the role column
DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (
    SELECT p.role FROM profiles p WHERE p.id = auth.uid()
  ));

-- Add a policy that allows admin to read all profiles
DROP POLICY IF EXISTS "admin_read_all_profiles" ON profiles;
CREATE POLICY "admin_read_all_profiles" ON profiles FOR SELECT
  TO authenticated USING (
    auth.uid() = id OR EXISTS (
      SELECT 1 FROM profiles p2 WHERE p2.id = auth.uid() AND p2.role = 'admin'
    )
  );

-- Drop the old select_own_profile and replace with one that also allows admin reads
DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (
    auth.uid() = id OR EXISTS (
      SELECT 1 FROM profiles p2 WHERE p2.id = auth.uid() AND p2.role = 'admin'
    )
  );

-- Allow admin to update any profile (for managing users)
DROP POLICY IF EXISTS "admin_update_all_profiles" ON profiles;
CREATE POLICY "admin_update_all_profiles" ON profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p2 WHERE p2.id = auth.uid() AND p2.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p2 WHERE p2.id = auth.uid() AND p2.role = 'admin'
    )
  );

-- Allow admin to update admin_settings
DROP POLICY IF EXISTS "update_admin_settings" ON admin_settings;
CREATE POLICY "update_admin_settings" ON admin_settings FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Allow admin to insert admin_settings
DROP POLICY IF EXISTS "insert_admin_settings" ON admin_settings;
CREATE POLICY "insert_admin_settings" ON admin_settings FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Allow admin to read all transactions
DROP POLICY IF EXISTS "admin_read_all_transactions" ON transactions;
CREATE POLICY "admin_read_all_transactions" ON transactions FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Allow admin to read all tontines
DROP POLICY IF EXISTS "admin_read_all_tontines" ON tontines;
CREATE POLICY "admin_read_all_tontines" ON tontines FOR SELECT
  TO authenticated USING (
    auth.uid() = created_by OR EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = tontines.id AND tontine_members.user_id = auth.uid()
    ) OR EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Allow admin to read all tontine_members
DROP POLICY IF EXISTS "admin_read_all_tontine_members" ON tontine_members;
CREATE POLICY "admin_read_all_tontine_members" ON tontine_members FOR SELECT
  TO authenticated USING (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM tontine_members tm2 WHERE tm2.tontine_id = tontine_members.tontine_id AND tm2.user_id = auth.uid()
    ) OR EXISTS (
      SELECT 1 FROM tontines WHERE tontines.id = tontine_members.tontine_id AND tontines.created_by = auth.uid()
    ) OR EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Allow admin to read all premium subscriptions
DROP POLICY IF EXISTS "admin_read_all_subscriptions" ON premium_subscriptions;
CREATE POLICY "admin_read_all_subscriptions" ON premium_subscriptions FOR SELECT
  TO authenticated USING (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Allow admin to update all premium subscriptions
DROP POLICY IF EXISTS "admin_update_all_subscriptions" ON premium_subscriptions;
CREATE POLICY "admin_update_all_subscriptions" ON premium_subscriptions FOR UPDATE
  TO authenticated
  USING (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- Insert default premium beneficiary accounts
INSERT INTO admin_settings (key, value) VALUES
  ('premium_orange_money', '+226 57376272'),
  ('premium_moov_money', '+226 61114297'),
  ('admin_setup_complete', 'false')
ON CONFLICT (key) DO NOTHING;

-- Create index on role for fast admin queries
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
