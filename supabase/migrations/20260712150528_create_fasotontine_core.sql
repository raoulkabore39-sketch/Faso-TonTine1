/*
# FasoTontine - Core Tables (Part 1)

Creates profiles and tontines tables with RLS policies.
Policies referencing tontine_members are added in Part 2 after that table exists.
*/

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  phone text DEFAULT '',
  avatar_url text DEFAULT '',
  preferred_language text NOT NULL DEFAULT 'fr',
  theme text NOT NULL DEFAULT 'light',
  pin_code text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON profiles;
CREATE POLICY "select_own_profile" ON profiles FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON profiles;
CREATE POLICY "insert_own_profile" ON profiles FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Tontines table
CREATE TABLE IF NOT EXISTS tontines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text DEFAULT '',
  logo_url text DEFAULT '',
  category text NOT NULL DEFAULT 'famille',
  max_participants int NOT NULL DEFAULT 10,
  contribution_amount numeric(12, 0) NOT NULL DEFAULT 5000,
  frequency text NOT NULL DEFAULT 'mensuelle',
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  status text NOT NULL DEFAULT 'active',
  invite_code text NOT NULL DEFAULT upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  rules text DEFAULT '',
  penalty_amount numeric(12, 0) NOT NULL DEFAULT 0,
  distribution_mode text NOT NULL DEFAULT 'rotation',
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE tontines ENABLE ROW LEVEL SECURITY;

-- Temporary simple policies (will be updated in Part 2)
DROP POLICY IF EXISTS "select_tontines" ON tontines;
CREATE POLICY "select_tontines" ON tontines FOR SELECT
  TO authenticated USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "insert_tontines" ON tontines;
CREATE POLICY "insert_tontines" ON tontines FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "update_tontines" ON tontines;
CREATE POLICY "update_tontines" ON tontines FOR UPDATE
  TO authenticated USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "delete_tontines" ON tontines;
CREATE POLICY "delete_tontines" ON tontines FOR DELETE
  TO authenticated USING (auth.uid() = created_by);

-- Tontine members table
CREATE TABLE IF NOT EXISTS tontine_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tontine_id uuid NOT NULL REFERENCES tontines(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member',
  position_order int NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active',
  joined_at timestamptz DEFAULT now(),
  UNIQUE(tontine_id, user_id)
);

ALTER TABLE tontine_members ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_tontine_members" ON tontine_members;
CREATE POLICY "select_tontine_members" ON tontine_members FOR SELECT
  TO authenticated USING (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM tontines WHERE tontines.id = tontine_members.tontine_id AND tontines.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "insert_tontine_members" ON tontine_members;
CREATE POLICY "insert_tontine_members" ON tontine_members FOR INSERT
  TO authenticated WITH CHECK (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM tontines WHERE tontines.id = tontine_members.tontine_id AND tontines.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "update_tontine_members" ON tontine_members;
CREATE POLICY "update_tontine_members" ON tontine_members FOR UPDATE
  TO authenticated USING (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM tontines WHERE tontines.id = tontine_members.tontine_id AND tontines.created_by = auth.uid()
    )
  ) WITH CHECK (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM tontines WHERE tontines.id = tontine_members.tontine_id AND tontines.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "delete_tontine_members" ON tontine_members;
CREATE POLICY "delete_tontine_members" ON tontine_members FOR DELETE
  TO authenticated USING (
    user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM tontines WHERE tontines.id = tontine_members.tontine_id AND tontines.created_by = auth.uid()
    )
  );

-- Now update tontines SELECT policy to include member access
DROP POLICY IF EXISTS "select_tontines" ON tontines;
CREATE POLICY "select_tontines" ON tontines FOR SELECT
  TO authenticated USING (
    auth.uid() = created_by OR EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = tontines.id AND tontine_members.user_id = auth.uid()
    )
  );

-- Update tontines UPDATE policy to include admin members
DROP POLICY IF EXISTS "update_tontines" ON tontines;
CREATE POLICY "update_tontines" ON tontines FOR UPDATE
  TO authenticated USING (
    auth.uid() = created_by OR EXISTS (
      SELECT 1 FROM tontine_members tm WHERE tm.tontine_id = tontines.id AND tm.user_id = auth.uid() AND tm.role = 'admin'
    )
  );

-- Trigger to create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, phone)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), COALESCE(NEW.raw_user_meta_data->>'phone', ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_tontines_created_by ON tontines(created_by);
CREATE INDEX IF NOT EXISTS idx_tontine_members_tontine_id ON tontine_members(tontine_id);
CREATE INDEX IF NOT EXISTS idx_tontine_members_user_id ON tontine_members(user_id);
