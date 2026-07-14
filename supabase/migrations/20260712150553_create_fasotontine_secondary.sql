/*
# FasoTontine - Secondary Tables (Part 2)

Creates contributions, payouts, notifications, messages, announcements,
connection_logs, and penalties tables with RLS policies.
*/

-- Contributions table
CREATE TABLE IF NOT EXISTS contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tontine_id uuid NOT NULL REFERENCES tontines(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES tontine_members(id) ON DELETE CASCADE,
  amount numeric(12, 0) NOT NULL,
  payment_method text DEFAULT 'manuel',
  status text NOT NULL DEFAULT 'pending',
  due_date date NOT NULL DEFAULT CURRENT_DATE,
  paid_date timestamptz,
  reference text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE contributions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_contributions" ON contributions;
CREATE POLICY "select_contributions" ON contributions FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = contributions.tontine_id AND tontine_members.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "insert_contributions" ON contributions;
CREATE POLICY "insert_contributions" ON contributions FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.id = contributions.member_id AND tontine_members.user_id = auth.uid()
    ) OR EXISTS (
      SELECT 1 FROM tontines WHERE tontines.id = contributions.tontine_id AND tontines.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "update_contributions" ON contributions;
CREATE POLICY "update_contributions" ON contributions FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = contributions.tontine_id AND tontine_members.user_id = auth.uid()
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = contributions.tontine_id AND tontine_members.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "delete_contributions" ON contributions;
CREATE POLICY "delete_contributions" ON contributions FOR DELETE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM tontines WHERE tontines.id = contributions.tontine_id AND tontines.created_by = auth.uid()
    )
  );

-- Payouts table
CREATE TABLE IF NOT EXISTS payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tontine_id uuid NOT NULL REFERENCES tontines(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount numeric(12, 0) NOT NULL,
  cycle_number int NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pending',
  validated_by uuid[] DEFAULT '{}',
  paid_date timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE payouts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_payouts" ON payouts;
CREATE POLICY "select_payouts" ON payouts FOR SELECT
  TO authenticated USING (
    recipient_id = auth.uid() OR EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = payouts.tontine_id AND tontine_members.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "insert_payouts" ON payouts;
CREATE POLICY "insert_payouts" ON payouts FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = payouts.tontine_id AND tontine_members.user_id = auth.uid() AND tontine_members.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "update_payouts" ON payouts;
CREATE POLICY "update_payouts" ON payouts FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = payouts.tontine_id AND tontine_members.user_id = auth.uid() AND tontine_members.role = 'admin'
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = payouts.tontine_id AND tontine_members.user_id = auth.uid() AND tontine_members.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "delete_payouts" ON payouts;
CREATE POLICY "delete_payouts" ON payouts FOR DELETE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = payouts.tontine_id AND tontine_members.user_id = auth.uid() AND tontine_members.role = 'admin'
    )
  );

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tontine_id uuid REFERENCES tontines(id) ON DELETE CASCADE,
  type text NOT NULL DEFAULT 'general',
  title text NOT NULL DEFAULT '',
  message text NOT NULL DEFAULT '',
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_notifications" ON notifications;
CREATE POLICY "select_own_notifications" ON notifications FOR SELECT
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "insert_own_notifications" ON notifications;
CREATE POLICY "insert_own_notifications" ON notifications FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "update_own_notifications" ON notifications;
CREATE POLICY "update_own_notifications" ON notifications FOR UPDATE
  TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "delete_own_notifications" ON notifications;
CREATE POLICY "delete_own_notifications" ON notifications FOR DELETE
  TO authenticated USING (user_id = auth.uid());

-- Messages table
CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tontine_id uuid NOT NULL REFERENCES tontines(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL DEFAULT '',
  type text NOT NULL DEFAULT 'text',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_messages" ON messages;
CREATE POLICY "select_messages" ON messages FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = messages.tontine_id AND tontine_members.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "insert_messages" ON messages;
CREATE POLICY "insert_messages" ON messages FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = messages.tontine_id AND tontine_members.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "delete_messages" ON messages;
CREATE POLICY "delete_messages" ON messages FOR DELETE
  TO authenticated USING (sender_id = auth.uid());

-- Announcements table
CREATE TABLE IF NOT EXISTS announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tontine_id uuid NOT NULL REFERENCES tontines(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_announcements" ON announcements;
CREATE POLICY "select_announcements" ON announcements FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = announcements.tontine_id AND tontine_members.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "insert_announcements" ON announcements;
CREATE POLICY "insert_announcements" ON announcements FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = announcements.tontine_id AND tontine_members.user_id = auth.uid() AND tontine_members.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "delete_announcements" ON announcements;
CREATE POLICY "delete_announcements" ON announcements FOR DELETE
  TO authenticated USING (author_id = auth.uid());

-- Connection logs table
CREATE TABLE IF NOT EXISTS connection_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device text DEFAULT '',
  ip_address text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE connection_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_logs" ON connection_logs;
CREATE POLICY "select_own_logs" ON connection_logs FOR SELECT
  TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "insert_own_logs" ON connection_logs;
CREATE POLICY "insert_own_logs" ON connection_logs FOR INSERT
  TO authenticated WITH CHECK (user_id = auth.uid());

-- Penalties table
CREATE TABLE IF NOT EXISTS penalties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tontine_id uuid NOT NULL REFERENCES tontines(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES tontine_members(id) ON DELETE CASCADE,
  amount numeric(12, 0) NOT NULL DEFAULT 0,
  reason text DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE penalties ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_penalties" ON penalties;
CREATE POLICY "select_penalties" ON penalties FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM tontine_members WHERE tontine_members.tontine_id = penalties.tontine_id AND tontine_members.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "insert_penalties" ON penalties;
CREATE POLICY "insert_penalties" ON penalties FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM tontines WHERE tontines.id = penalties.tontine_id AND tontines.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "update_penalties" ON penalties;
CREATE POLICY "update_penalties" ON penalties FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM tontines WHERE tontines.id = penalties.tontine_id AND tontines.created_by = auth.uid()
    )
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_contributions_tontine_id ON contributions(tontine_id);
CREATE INDEX IF NOT EXISTS idx_contributions_member_id ON contributions(member_id);
CREATE INDEX IF NOT EXISTS idx_payouts_tontine_id ON payouts(tontine_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_tontine_id ON messages(tontine_id);
CREATE INDEX IF NOT EXISTS idx_announcements_tontine_id ON announcements(tontine_id);
CREATE INDEX IF NOT EXISTS idx_connection_logs_user_id ON connection_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_penalties_tontine_id ON penalties(tontine_id);
