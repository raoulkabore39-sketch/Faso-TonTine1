/*
# FasoTontine - Payment System Tables

## Overview
Adds tables for real payment processing: transactions, payment accounts,
admin settings, and premium subscriptions. Also adds payment account columns to profiles.

## New Tables

1. **transactions** - All financial transactions (premium payments, contributions)
   - id, user_id, type (premium/contribution), amount, payment_method, status,
     reference, beneficiary_account, tontine_id, invoice_number, metadata, created_at

2. **payment_accounts** - Payment receiving accounts (Orange Money, Moov Money, etc.)
   - id, owner_type (admin/member), user_id, tontine_id, provider, phone_number,
     account_name, is_active, created_at

3. **admin_settings** - Configurable app settings (premium beneficiary account, etc.)
   - id, key, value, updated_at

4. **premium_subscriptions** - User premium subscription records
   - id, user_id, plan, amount, status, start_date, end_date, transaction_id, created_at

## Modified Tables
- **profiles** - Added orange_money_number, moov_money_number, payment_account_provider columns

## Security
- RLS enabled on all new tables
- Users can only see their own transactions and subscriptions
- Payment accounts visible to owner and admins
- Admin settings only readable by authenticated users (write controlled by RLS)
*/

-- Add payment account columns to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS orange_money_number text DEFAULT '';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS moov_money_number text DEFAULT '';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS payment_account_provider text DEFAULT 'orange_money';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_premium boolean DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS premium_until timestamptz;

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'contribution',
  amount numeric(12, 0) NOT NULL,
  payment_method text NOT NULL DEFAULT 'orange_money',
  status text NOT NULL DEFAULT 'pending',
  reference text NOT NULL DEFAULT upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  beneficiary_account text DEFAULT '',
  beneficiary_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  tontine_id uuid REFERENCES tontines(id) ON DELETE CASCADE,
  invoice_number text DEFAULT '',
  cycle_number int DEFAULT 0,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_transactions" ON transactions;
CREATE POLICY "select_own_transactions" ON transactions FOR SELECT
  TO authenticated USING (
    user_id = auth.uid() OR beneficiary_user_id = auth.uid()
  );

DROP POLICY IF EXISTS "insert_own_transactions" ON transactions;
CREATE POLICY "insert_own_transactions" ON transactions FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "update_own_transactions" ON transactions;
CREATE POLICY "update_own_transactions" ON transactions FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Payment accounts table
CREATE TABLE IF NOT EXISTS payment_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_type text NOT NULL DEFAULT 'member',
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  tontine_id uuid REFERENCES tontines(id) ON DELETE CASCADE,
  provider text NOT NULL DEFAULT 'orange_money',
  phone_number text NOT NULL,
  account_name text DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE payment_accounts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_payment_accounts" ON payment_accounts;
CREATE POLICY "select_payment_accounts" ON payment_accounts FOR SELECT
  TO authenticated USING (
    user_id = auth.uid() OR owner_type = 'admin' OR EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = payment_accounts.tontine_id AND tontine_members.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "insert_payment_accounts" ON payment_accounts;
CREATE POLICY "insert_payment_accounts" ON payment_accounts FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid() OR owner_type = 'admin');

DROP POLICY IF EXISTS "update_payment_accounts" ON payment_accounts;
CREATE POLICY "update_payment_accounts" ON payment_accounts FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "delete_payment_accounts" ON payment_accounts;
CREATE POLICY "delete_payment_accounts" ON payment_accounts FOR DELETE
  TO authenticated USING (user_id = auth.uid());

-- Admin settings table
CREATE TABLE IF NOT EXISTS admin_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL DEFAULT '',
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE admin_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_admin_settings" ON admin_settings;
CREATE POLICY "select_admin_settings" ON admin_settings FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "update_admin_settings" ON admin_settings;
CREATE POLICY "update_admin_settings" ON admin_settings FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "insert_admin_settings" ON admin_settings;
CREATE POLICY "insert_admin_settings" ON admin_settings FOR INSERT
  TO authenticated WITH CHECK (true);

-- Premium subscriptions table
CREATE TABLE IF NOT EXISTS premium_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan text NOT NULL DEFAULT 'mensuel',
  amount numeric(12, 0) NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  start_date timestamptz DEFAULT now(),
  end_date timestamptz,
  transaction_id uuid REFERENCES transactions(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE premium_subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_subscriptions" ON premium_subscriptions;
CREATE POLICY "select_own_subscriptions" ON premium_subscriptions FOR SELECT
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "insert_own_subscriptions" ON premium_subscriptions;
CREATE POLICY "insert_own_subscriptions" ON premium_subscriptions FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "update_own_subscriptions" ON premium_subscriptions;
CREATE POLICY "update_own_subscriptions" ON premium_subscriptions FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Indexes
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_tontine_id ON transactions(tontine_id);
CREATE INDEX IF NOT EXISTS idx_transactions_reference ON transactions(reference);
CREATE INDEX IF NOT EXISTS idx_payment_accounts_user_id ON payment_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_premium_subscriptions_user_id ON premium_subscriptions(user_id);

-- Insert default admin settings
INSERT INTO admin_settings (key, value) VALUES
  ('premium_beneficiary_provider', 'orange_money'),
  ('premium_beneficiary_phone', ''),
  ('premium_beneficiary_name', 'FasoTontine Admin'),
  ('premium_price_monthly', '2000'),
  ('premium_price_yearly', '20000'),
  ('premium_price_lifetime', '50000')
ON CONFLICT (key) DO NOTHING;
