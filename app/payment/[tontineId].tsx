import { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/hooks/useAuth';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Badge } from '@/components/Badge';
import { supabase } from '@/lib/supabase';
import { formatFCFA } from '@/lib/theme';
import { processContributionPayment, getCurrentBeneficiary, downloadReceipt, type BeneficiaryInfo, type Transaction } from '@/lib/payments';
import { ChevronLeft, Smartphone, CreditCard, Banknote, Check, Wallet, Shield, AlertCircle, User, FileText, Download } from 'lucide-react-native';
import { parsePaymentSMS } from './SmsParser'; // ou '../SmsParser' si le fichier est au-dessus
import { LinearGradient } from 'expo-linear-gradient';      

export default function PaymentScreen() {
  const { tontineId } = useLocalSearchParams<{ tontineId: string }>();
  const{ profile } = useAuth();
  const router = useRouter();
  const { theme } = useTheme();
  const [sms, setSms] = useState('')
const [loadingPayment, setLoadingPayment] = useState(false)
const NUMERO_PAIEMENT = '56XXX'; // METS TON NUMERO MOOV/ORANGE ICI
const MONTANT_ABONNEMENT = 20000;

const creerDemandePaiement = async () => {
  if(!profile) return alert("Connecte-toi d'abord")
  // 1. On crée la demande dans supabase
  const { error } = await supabase.from('paiements').insert({
    user_id: profile.id,
    tontine_id: tontineId, // important pour lier à la tontine
    montant: MONTANT_ABONNEMENT, 
    statut: 'en_attente'
  })
  if(error) return alert(error.message)
  alert(`1. Envoie ${formatFCFA(MONTANT_ABONNEMENT)} sur le ${NUMERO_PAIEMENT}\n2. Copie le SMS de confirmation\n3. Colle-le en dessous`)
}

const validerPaiement = async () => {
  setLoadingPayment(true)
  const { amount, transactionId } = parsePaymentSMS(sms)

  if(amount !== MONTANT_ABONNEMENT) {
    setLoadingPayment(false)
    return alert("Montant incorrect. Doit être 20 000 FCFA")
  }

  // Vérifier que la transaction n'a pas déjà été utilisée
  const { data: dejaUtilise } = await supabase.from('paiements').select('id').eq('transaction_id', transactionId).maybeSingle()
  if(dejaUtilise) {setLoadingPayment(false); return alert("Ce SMS a déjà été utilisé")}

  // Chercher la demande "en_attente" pour cette tontine
  const { data: paiement } = await supabase.from('paiements')
    .select('*')
    const creerDemandePaiement = async () => {
  if(!profile) return alert("Connecte-toi d'abord") // <-- AJOUTE CETTE LIGNE

  const { error } = await supabase.from('paiements').insert({
    user_id: profile.id,
    tontine_id: tontineId,
    montant: MONTANT_ABONNEMENT, 
    statut: 'en_attente'
  })
    .eq('user_id', profile.id)
    .eq('tontine_id', tontineId)
    .eq('statut', 'en_attente')
    .maybeSingle()
  if(!paiement) {setLoadingPayment(false); return alert("Clique d'abord sur S'abonner")}

  // 1. Marquer payé
  await supabase.from('paiements').update({statut: 'paye', transaction_id: transactionId}).eq('id', paiement.id)

  // 2. Activer l'user dans la tontine
  await supabase.from('tontine_members').update({
    statut_paiement: 'paye',
    const :validerPaiement = async (smsColle: string) => {
  setLoadingPayment(true)
  const { amount, transactionId } = parsePaymentSMS(smsColle)

  if(!profile) { // <-- AJOUTE CE BLOC
    setLoadingPayment(false)
    return alert("Connecte-toi d'abord")
  }

  if(amount !== MONTANT_ABONNEMENT) {
    date_paiement: new Date().toISOString()
  }).eq('user_id', profile.id).eq('tontine_id', tontineId)

  setLoadingPayment(false)
  alert("Paiement validé! Tu es maintenant membre actif.")
  router.back() // renvoie en arrière
}
  const { profile , loading:authloading} = useAuth();
  const [tontine, setTontine] = useState<any>(null);
  const [member, setMember] = useState<any>(null);
  const [beneficiary, setBeneficiary] = useState<BeneficiaryInfo | null>(null);
  const [cycleNumber, setCycleNumber] = useState(1);
  const [method, setMethod] = useState('orange_money');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [receipt, setReceipt] = useState<Transaction | null>(null);

  const loadData = useCallback(async () => {
    if (!tontineId || !profile) return;
    const { data: tontineData } = await supabase
      .from('tontines')
      .select('*')
      .eq('id', tontineId)
      .maybeSingle();
    setTontine(tontineData);
    if (tontineData) setAmount(String(tontineData.contribution_amount));

    const { data: memberData } = await supabase
      .from('tontine_members')
      .select('id, position_order')
      .eq('tontine_id', tontineId)
      .eq('user_id', profile.id)
      .maybeSingle();
    setMember(memberData);

    const { count } = await supabase
      .from('contributions')
      .select('*', { count: 'exact', head: true })
      .eq('tontine_id', tontineId)
      .eq('status', 'paid');

    const cycle = (count || 0) + 1;
    setCycleNumber(cycle);

    const ben = await getCurrentBeneficiary(tontineId, cycle);
    setBeneficiary(ben);
  }, [tontineId, profile]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handlePay() {
    setError('');
    if (!amount || Number(amount) <= 0) {
      setError('Montant invalide');
      return;
    }
    if (!member) {
      setError('Vous n\'êtes pas membre de cette tontine');
      return;
    }
    if (!profile) {
      setError('Chargement de vos informations .....Veuillez réessayer dans un instant');
      return;
    }

    setLoading(true);
    try {
      const result = await processContributionPayment(
        profile.id,
        tontineId,
        member.id,
        Number(amount),
        method as any,
        cycleNumber
      );

      if (!result.success) {
        setError(result.error || 'Erreur lors du paiement');
        return;
      }

      if (result.reference) {
        const { data } = await supabase
          .from('transactions')
          .select('*')
          .eq('reference', result.reference)
          .maybeSingle();
        if (data) setReceipt(data as Transaction);
      }

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du paiement');
    } finally {
      setLoading(false);
    }
  }

  function handleDownloadReceipt() {
    if (!receipt || !profile || !beneficiary) return;
    downloadReceipt(receipt, profile.full_name, beneficiary.full_name);
  }

  const methods = [
    { key: 'orange_money', label: 'Orange Money', icon: Smartphone, color: '#f97316' },
    { key: 'moov_money', label: 'Moov Money', icon: Smartphone, color: '#3b82f6' },
    { key: 'carte', label: 'Carte bancaire', icon: CreditCard, color: theme.primary[600] },
    { key: 'manuel', label: 'Paiement manuel', icon: Banknote, color: theme.subtext },
  ];

  if (success) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <ScrollView contentContainerStyle={styles.successContent}>
          <LinearGradient colors={[theme.primary[400], theme.primary[600]]} style={styles.successCircle}>
            <Check size={48} color="#ffffff" strokeWidth={3} />
          </LinearGradient>
          <ThemedText variant="heading" style={{ marginTop: 24, textAlign: 'center' }}>
            Paiement réussi!
          </ThemedText>
          <ThemedText variant="body" color={theme.subtext} style={{ marginTop: 8, textAlign: 'center' }}>
            Votre cotisation de {formatFCFA(Number(amount))} a été versée à {beneficiary?.full_name || 'le bénéficiaire'}.
          </ThemedText>

          {receipt && (
            <Card style={styles.receiptCard}>
              <View style={styles.receiptHeader}>
                <FileText size={20} color={theme.primary[600]} />
                <ThemedText variant="label">Reçu {receipt.invoice_number}</ThemedText>
              </View>
              <View style={styles.receiptRow}>
                <ThemedText variant="small" color={theme.subtext}>Montant</ThemedText>
                <ThemedText variant="label">{formatFCFA(receipt.amount)}</ThemedText>
              </View>
              <View style={styles.receiptRow}>
                <ThemedText variant="small" color={theme.subtext}>Bénéficiaire</ThemedText>
                <ThemedText variant="small">{beneficiary?.full_name}</ThemedText>
              </View>
              <View style={styles.receiptRow}>
                <ThemedText variant="small" color={theme.subtext}>Référence</ThemedText>
                <ThemedText variant="small">{receipt.reference}</ThemedText>
              </View>
              <View style={styles.receiptRow}>
                <ThemedText variant="small" color={theme.subtext}>Cycle</ThemedText>
                <ThemedText variant="small">#{cycleNumber}</ThemedText>
              </View>
              <Button title="Télécharger le reçu" onPress={handleDownloadReceipt} variant="outline" icon={<Download size={18} color={theme.primary[600]} />} />
            </Card>
          )}

          <Button title="Terminer" onPress={() => router.back()} style={{ marginTop: 16 }} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} />
        </TouchableOpacity>
        <ThemedText variant="subheading">Cotiser</ThemedText>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {tontine && (
            <Card style={styles.tontineCard}>
              <View style={styles.tontineHeader}>
                <View style={[styles.tontineIcon, { backgroundColor: theme.primary[100] }]}>
                  <Wallet size={20} color={theme.primary[600]} />
                </View>
                <View>
                  <ThemedText variant="label">{tontine.name}</ThemedText>
                  <ThemedText variant="small" color={theme.subtext}>
                    Cotisation: {formatFCFA(Number(tontine.contribution_amount))} - Cycle #{cycleNumber}
                  </ThemedText>
                </View>
              </View>
            </Card>
          )}

          {beneficiary && (
            <Card style={styles.beneficiaryCard}>
              <View style={styles.beneficiaryHeader}>
                <View style={[styles.beneficiaryIcon, { backgroundColor: theme.secondary[100] }]}>
                  <User size={18} color={theme.secondary[600]} />
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText variant="small" color={theme.subtext}>Bénéficiaire de ce cycle</ThemedText>
                  <ThemedText variant="label">{beneficiary.full_name}</ThemedText>
                </View>
                <Badge label={`Cycle ${cycleNumber}`} variant="secondary" size="sm" />
              </View>
              {beneficiary.phone_number ? (
                <View style={styles.beneficiaryAccount}>
                  <Smartphone size={14} color={theme.subtext} />
                  <ThemedText variant="small" color={theme.subtext}>
                    {beneficiary.phone_number} ({beneficiary.provider === 'orange_money' ? 'Orange Money' : 'Moov Money'})
                  </ThemedText>
                </View>
              ) : (
                <View style={styles.beneficiaryWarning}>
                  <AlertCircle size={14} color={theme.warning} />
                  <ThemedText variant="small" color={theme.warning}>
                    Le bénéficiaire n'a pas encore renseigné son numéro de paiement
                  </ThemedText>
                </View>
              )}
            </Card>
          )}

          <ThemedText variant="label" color={theme.subtext} style={styles.fieldLabel}>
            Montant (FCFA)
          </ThemedText>
          <Input
            placeholder="5000"
            value={amount}
            onChangeText={setAmount}
            keyboardType="numeric"
            leftIcon={<Wallet size={20} color={theme.muted} />}
          />

          <ThemedText variant="label" color={theme.subtext} style={styles.fieldLabel}>
            Méthode de paiement
          </ThemedText>
          <View style={styles.methodsList}>
            {methods.map((m) => {
              const Icon = m.icon;
              const selected = method === m.key;
              return (
                <TouchableOpacity key={m.key} onPress={() => setMethod(m.key)}>
                  <Card style={[styles.methodCard, selected && { borderColor: theme.primary[600], borderWidth: 2 }]}>
                    <View style={[styles.methodIcon, { backgroundColor: m.color }]}>
                      <Icon size={20} color="#ffffff" />
                    </View>
                    <ThemedText variant="label" style={{ flex: 1 }}>{m.label}</ThemedText>
                    {selected && (
                      <View style={[styles.checkIcon, { backgroundColor: theme.primary[600] }]}>
                        <Check size={14} color="#ffffff" />
                      </View>
                    )}
                  </Card>
                </TouchableOpacity>
              );
            })}
          </View>

          <Card style={styles.securityCard}>
            <Shield size={18} color={theme.primary[600]} />
            <ThemedText variant="small" color={theme.subtext} style={{ flex: 1 }}>
              Paiement sécurisé. Le montant est versé au compte du bénéficiaire du cycle. Un reçu sera généré. Les doubles paiements sont automatiquement bloqués.
            </ThemedText>
          </Card>

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: theme.error + '15' }]}>
              <AlertCircle size={16} color={theme.error} />
              <ThemedText variant="caption" color={theme.error} style={{ flex: 1, marginLeft: 8 }}>{error}</ThemedText>
            </View>
          ) : null}

          <View style={styles.spacer} />
        </ScrollView>

        <View style={styles.footer}>
          <Button
            title={`Payer ${amount ? formatFCFA(Number(amount)) : ''}`}
            onPress={handlePay}
            loading={loading}
          />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
  <Card style={{ marginTop: 20 }}>
  <ThemedText style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 10 }}>
    Payer par Moov Money / Orange Money
  </ThemedText>
  
  <Button 
    title={`1. Payer ${formatFCFA(MONTANT_ABONNEMENT)}`} 
    onPress={creerDemandePaiement}
    icon={<Smartphone size={16} />}
  />

  <Input 
    style={{ marginTop: 15 }}
    label="2. Colle ici le SMS de confirmation"
    placeholder="Vous avez recu 20 000 FCFA..."
    value={sms}
    onChangeText={setSms}
    multiline
    numberOfLines={4}
  />

  <Button 
    title="3. Valider le paiement" 
    onPress={validerPaiement} 
    loading={loadingPayment}
    style={{ marginTop: 10 }}
    icon={<Check size={16} />}
  />
</Card>
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 12 },
  backButton: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 20 },
  tontineCard: { marginBottom: 12 },
  tontineHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tontineIcon: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  beneficiaryCard: { marginBottom: 24, gap: 12 },
  beneficiaryHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  beneficiaryIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  beneficiaryAccount: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 52 },
  beneficiaryWarning: { flexDirection: 'row', alignItems: 'center', gap: 6, marginLeft: 52 },
  fieldLabel: { marginBottom: 10 },
  methodsList: { gap: 10, marginBottom: 24 },
  methodCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 0 },
  methodIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  checkIcon: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  securityCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  errorBox: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, marginBottom: 16 },
  spacer: { height: 20 },
  footer: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 12 },
  successCircle: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center', alignSelf: 'center' },
  successContent: { paddingTop: 60, paddingHorizontal: 24, alignItems: 'center' },
  receiptCard: { width: '100%', marginTop: 24, gap: 12 },
  receiptHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  receiptRow: { flexDirection: 'row', justifyContent: 'space-between' },
});
}
