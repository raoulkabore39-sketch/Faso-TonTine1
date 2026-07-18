'use client'
import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'

export default function PaymentPage() {
  const [user, setUser] = useState(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        window.location.href = '/login' 
      } else {
        setUser(data.user)
      }
    })
  }, [])

  if(!user) return <p> Vérification... </p>;
   return (
    <div>/*                                      */</div>
   );
  }

  

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

export type Profile = {
  id: string;
  full_name: string;
  phone: string;
  avatar_url: string;
  preferred_language: string;
  theme: string;
  pin_code: string;
  orange_money_number: string;
  moov_money_number: string;
  payment_account_provider: string;
  is_premium: boolean;
  premium_until: string | null;
  role: string;
  created_at: string;
};

export type Tontine = {
  id: string;
  name: string;
  description: string;
  logo_url: string;
  category: string;
  max_participants: number;
  contribution_amount: number;
  frequency: string;
  start_date: string;
  end_date: string | null;
  status: string;
  invite_code: string;
  rules: string;
  penalty_amount: number;
  distribution_mode: string;
  created_by: string;
  created_at: string;
};

export type TontineMember = {
  id: string;
  tontine_id: string;
  user_id: string;
  role: string;
  position_order: number;
  status: string;
  joined_at: string;
};

export type Contribution = {
  id: string;
  tontine_id: string;
  member_id: string;
  amount: number;
  payment_method: string;
  status: string;
  due_date: string;
  paid_date: string | null;
  reference: string;
  created_at: string;
};

export type Payout = {
  id: string;
  tontine_id: string;
  recipient_id: string;
  amount: number;
  cycle_number: number;
  status: string;
  validated_by: string[];
  paid_date: string | null;
  created_at: string;
};

export type Notification = {
  id: string;
  user_id: string;
  tontine_id: string | null;
  type: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
};

export type Message = {
  id: string;
  tontine_id: string;
  sender_id: string;
  content: string;
  type: string;
  created_at: string;
};

export type Announcement = {
  id: string;
  tontine_id: string;
  author_id: string;
  title: string;
  content: string;
  created_at: string;
};

export type ConnectionLog = {
  id: string;
  user_id: string;
  device: string;
  ip_address: string;
  created_at: string;
};

export type Penalty = {
  id: string;
  tontine_id: string;
  member_id: string;
  amount: number;
  reason: string;
  status: string;
  created_at: string;
};
}
