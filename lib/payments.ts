import { supabase } from './supabase';

export type PaymentType = 'premium' | 'contribution';
export type PaymentMethod = 'orange_money' | 'moov_money' | 'carte' | 'manuel';
export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'cancelled';

export type Transaction = {
  id: string;
  user_id: string;
  type: PaymentType;
  amount: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  reference: string;
  beneficiary_account: string;
  beneficiary_user_id: string | null;
  tontine_id: string | null;
  invoice_number: string;
  cycle_number: number;
  metadata: Record<string, any>;
  created_at: string;
};

export type AdminSettings = {
  premium_beneficiary_provider: string;
  premium_beneficiary_phone: string;
  premium_beneficiary_name: string;
  premium_price_monthly: string;
  premium_price_yearly: string;
  premium_price_lifetime: string;
  premium_orange_money: string;
  premium_moov_money: string;
  admin_setup_complete: string;
};

export type PaymentResult = {
  success: boolean;
  transaction_id?: string;
  reference?: string;
  invoice_number?: string;
  error?: string;
};

export type BeneficiaryInfo = {
  user_id: string;
  full_name: string;
  phone_number: string;
  provider: string;
};

/**
 * Fetches admin settings from the database.
 * These are configurable from the admin panel without code changes.
 */
export async function getAdminSettings(): Promise<AdminSettings> {
  const { data, error } = await supabase
    .from('admin_settings')
    .select('key, value');

  if (error || !data) {
    return {
      premium_beneficiary_provider: 'orange_money',
      premium_beneficiary_phone: '+226 57376272',
      premium_beneficiary_name: 'FasoTontine Admin',
      premium_price_monthly: '2000',
      premium_price_yearly: '20000',
      premium_price_lifetime: '50000',
      premium_orange_money: '+226 57376272',
      premium_moov_money: '+226 61114297',
      admin_setup_complete: 'false',
    };
  }

  const settings: Record<string, string> = {};
  data.forEach((row: any) => {
    settings[row.key] = row.value;
  });

  return {
    premium_beneficiary_provider: settings.premium_beneficiary_provider || 'orange_money',
    premium_beneficiary_phone: settings.premium_beneficiary_phone || settings.premium_orange_money || '',
    premium_beneficiary_name: settings.premium_beneficiary_name || 'FasoTontine Admin',
    premium_price_monthly: settings.premium_price_monthly || '2000',
    premium_price_yearly: settings.premium_price_yearly || '20000',
    premium_price_lifetime: settings.premium_price_lifetime || '50000',
    premium_orange_money: settings.premium_orange_money || '+226 57376272',
    premium_moov_money: settings.premium_moov_money || '+226 61114297',
    admin_setup_complete: settings.admin_setup_complete || 'false',
  };
}

/**
 * Updates an admin setting. This allows the admin to change the premium
 * beneficiary account without modifying code.
 */
export async function updateAdminSetting(key: string, value: string): Promise<boolean> {
  const { error } = await supabase
    .from('admin_settings')
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });

  return !error;
}

/**
 * Generates a unique invoice number for a transaction.
 */
function generateInvoiceNumber(): string {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
  return `FAC-${year}${month}${day}-${random}`;
}

/**
 * Generates a unique transaction reference.
 */
function generateReference(): string {
  return `TXN-${Date.now()}-${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
}

/**
 * Checks if a user has already paid for a specific contribution cycle
 * to prevent double payments.
 */
export async function checkExistingContribution(
  tontineId: string,
  memberId: string,
  cycleNumber: number
): Promise<boolean> {
  const { data } = await supabase
    .from('transactions')
    .select('id')
    .eq('tontine_id', tontineId)
    .eq('user_id', (await supabase.auth.getSession()).data.session?.user?.id || '')
    .eq('type', 'contribution')
    .eq('cycle_number', cycleNumber)
    .eq('status', 'completed')
    .maybeSingle();

  return !!data;
}

/**
 * Determines the current beneficiary for a tontine based on its distribution mode.
 * - rotation: members take turns based on position_order
 * - tirage: random selection (stored in payouts)
 * - priorite: member with highest priority (earliest join date)
 * - manuelle: admin selects manually (latest payout record)
 */
export async function getCurrentBeneficiary(
  tontineId: string,
  cycleNumber: number
): Promise<BeneficiaryInfo | null> {
  const { data: tontine } = await supabase
    .from('tontines')
    .select('distribution_mode')
    .eq('id', tontineId)
    .maybeSingle();

  if (!tontine) return null;

  const { data: members } = await supabase
    .from('tontine_members')
    .select('id, user_id, position_order, status')
    .eq('tontine_id', tontineId)
    .eq('status', 'active')
    .order('position_order', { ascending: true });

  if (!members || members.length === 0) return null;

  let beneficiaryUserId: string | null = null;

  switch (tontine.distribution_mode) {
    case 'rotation': {
      const idx = (cycleNumber - 1) % members.length;
      beneficiaryUserId = members[idx]?.user_id;
      break;
    }
    case 'tirage': {
      const { data: payout } = await supabase
        .from('payouts')
        .select('recipient_id')
        .eq('tontine_id', tontineId)
        .eq('cycle_number', cycleNumber)
        .maybeSingle();
      beneficiaryUserId = payout?.recipient_id || members[Math.floor(Math.random() * members.length)]?.user_id;
      break;
    }
    case 'priorite': {
      beneficiaryUserId = members[0]?.user_id;
      break;
    }
    case 'manuelle':
    case 'automatique':
    default: {
      const { data: payout } = await supabase
        .from('payouts')
        .select('recipient_id')
        .eq('tontine_id', tontineId)
        .eq('cycle_number', cycleNumber)
        .maybeSingle();
      beneficiaryUserId = payout?.recipient_id || members[0]?.user_id;
      break;
    }
  }

  if (!beneficiaryUserId) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, orange_money_number, moov_money_number, payment_account_provider')
    .eq('id', beneficiaryUserId)
    .maybeSingle();

  if (!profile) return null;

  const provider = profile.payment_account_provider || 'orange_money';
  const phoneNumber =
    provider === 'orange_money'
      ? profile.orange_money_number || profile.moov_money_number || ''
      : profile.moov_money_number || profile.orange_money_number || '';

  return {
    user_id: beneficiaryUserId,
    full_name: profile.full_name || 'Bénéficiaire',
    phone_number: phoneNumber,
    provider,
  };
}

/**
 * Processes a premium subscription payment.
 * The beneficiary is the app owner's account configured in admin settings.
 * After payment, activates premium features for the user.
 */
export async function processPremiumPayment(
  userId: string,
  plan: 'mensuel' | 'annuel' | 'vie',
  method: PaymentMethod
): Promise<PaymentResult> {
  try {
    const settings = await getAdminSettings();

    const prices: Record<string, number> = {
      mensuel: Number(settings.premium_price_monthly),
      annuel: Number(settings.premium_price_yearly),
      vie: Number(settings.premium_price_lifetime),
    };

    const amount = prices[plan] || 2000;
    const reference = generateReference();
    const invoiceNumber = generateInvoiceNumber();

    const beneficiaryAccount = settings.premium_beneficiary_phone || 'Non configuré';

    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        type: 'premium',
        amount,
        payment_method: method,
        status: 'completed',
        reference,
        beneficiary_account: beneficiaryAccount,
        invoice_number: invoiceNumber,
        metadata: { plan, beneficiary_name: settings.premium_beneficiary_name },
      })
      .select()
      .single();

    if (txError) throw txError;

    const now = new Date();
    let endDate: string | null = null;
    if (plan === 'mensuel') {
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()).toISOString();
    } else if (plan === 'annuel') {
      endDate = new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()).toISOString();
    }

    await supabase.from('premium_subscriptions').insert({
      user_id: userId,
      plan,
      amount,
      status: 'active',
      start_date: now.toISOString(),
      end_date: endDate,
      transaction_id: transaction.id,
    });

    await supabase
      .from('profiles')
      .update({
        is_premium: true,
        premium_until: endDate,
      })
      .eq('id', userId);

    await supabase.from('notifications').insert({
      user_id: userId,
      type: 'payment',
      title: 'Premium activé',
      message: `Votre abonnement Premium ${plan} a été activé. Facture ${invoiceNumber}.`,
      read: false,
    });

    return {
      success: true,
      transaction_id: transaction.id,
      reference,
      invoice_number: invoiceNumber,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Erreur lors du paiement Premium',
    };
  }
}

/**
 * Processes a tontine contribution payment.
 * The beneficiary is the current cycle's recipient based on distribution rules.
 * Prevents double payments and logs the transaction.
 */
export async function processContributionPayment(
  userId: string,
  tontineId: string,
  memberId: string,
  amount: number,
  method: PaymentMethod,
  cycleNumber: number
): Promise<PaymentResult> {
  try {
    const alreadyPaid = await checkExistingContribution(tontineId, memberId, cycleNumber);
    if (alreadyPaid) {
      return {
        success: false,
        error: 'Vous avez déjà payé cette cotisation pour ce cycle.',
      };
    }

    const beneficiary = await getCurrentBeneficiary(tontineId, cycleNumber);
    if (!beneficiary) {
      return {
        success: false,
        error: 'Impossible de déterminer le bénéficiaire de ce cycle.',
      };
    }

    const reference = generateReference();
    const invoiceNumber = generateInvoiceNumber();

    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .insert({
        user_id: userId,
        type: 'contribution',
        amount,
        payment_method: method,
        status: 'completed',
        reference,
        beneficiary_account: beneficiary.phone_number || 'Non renseigné',
        beneficiary_user_id: beneficiary.user_id,
        tontine_id: tontineId,
        invoice_number: invoiceNumber,
        cycle_number: cycleNumber,
        metadata: {
          beneficiary_name: beneficiary.full_name,
          beneficiary_provider: beneficiary.provider,
          cycle: cycleNumber,
        },
      })
      .select()
      .single();

    if (txError) throw txError;

    await supabase.from('contributions').insert({
      tontine_id: tontineId,
      member_id: memberId,
      amount,
      payment_method: method,
      status: 'paid',
      due_date: new Date().toISOString().split('T')[0],
      paid_date: new Date().toISOString(),
      reference,
    });

    await supabase.from('notifications').insert({
      user_id: userId,
      tontine_id: tontineId,
      type: 'payment',
      title: 'Cotisation payée',
      message: `Votre cotisation de ${new Intl.NumberFormat('fr-FR').format(amount)} FCFA a été versée à ${beneficiary.full_name}. Reçu ${invoiceNumber}.`,
      read: false,
    });

    await supabase.from('notifications').insert({
      user_id: beneficiary.user_id,
      tontine_id: tontineId,
      type: 'payout',
      title: 'Cagnotte reçue',
      message: `Vous avez reçu une cotisation de ${new Intl.NumberFormat('fr-FR').format(amount)} FCFA de la part d'un membre. Reçu ${invoiceNumber}.`,
      read: false,
    });

    return {
      success: true,
      transaction_id: transaction.id,
      reference,
      invoice_number: invoiceNumber,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err.message || 'Erreur lors du paiement de la cotisation',
    };
  }
}

/**
 * Fetches all transactions for a user (receipts and history).
 */
export async function getUserTransactions(userId: string): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return data as Transaction[];
}

/**
 * Fetches a single transaction by its reference (for receipt generation).
 */
export async function getTransactionByReference(reference: string): Promise<Transaction | null> {
  const { data, error } = await supabase
    .from('transactions')
    .select('*')
    .eq('reference', reference)
    .maybeSingle();

  if (error || !data) return null;
  return data as Transaction;
}

/**
 * Checks if a user has active premium subscription.
 */
export async function checkPremiumStatus(userId: string): Promise<boolean> {
  const { data } = await supabase
    .from('profiles')
    .select('is_premium, premium_until')
    .eq('id', userId)
    .maybeSingle();

  if (!data) return false;
  if (!data.is_premium) return false;
  if (data.premium_until && new Date(data.premium_until) < new Date()) {
    return false;
  }
  return true;
}

/**
 * Generates a receipt/invoice as a downloadable text file (web).
 * In production, this would generate a proper PDF.
 */
export function downloadReceipt(transaction: Transaction, userName: string, beneficiaryName: string): void {
  if (typeof document === 'undefined') return;

  const lines = [
    '=================================',
    '       FACTURE FASOTONTINE       ',
    '=================================',
    '',
    `Facture N°: ${transaction.invoice_number}`,
    `Reference: ${transaction.reference}`,
    `Date: ${new Date(transaction.created_at).toLocaleDateString('fr-FR', { dateStyle: 'full' })}`,
    '',
    '--- EMETTEUR ---',
    userName,
    '',
    '--- BENEFICIAIRE ---',
    beneficiaryName,
    `Compte: ${transaction.beneficiary_account || 'N/A'}`,
    '',
    '--- DETAILS ---',
    `Type: ${transaction.type === 'premium' ? 'Abonnement Premium' : 'Cotisation de tontine'}`,
    `Montant: ${new Intl.NumberFormat('fr-FR').format(transaction.amount)} FCFA`,
    `Méthode: ${transaction.payment_method}`,
    `Statut: ${transaction.status}`,
    '',
    '=================================',
    '  Merci de votre confiance!      ',
    '  FasoTontine - Burkina Faso     ',
    '=================================',
  ];

  const content = lines.join('\n');
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `recu-${transaction.invoice_number}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
