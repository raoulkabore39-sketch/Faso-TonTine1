import { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Badge } from '@/components/Badge';
import { supabase } from '@/lib/supabase';
import { processPremiumPayment, getAdminSettings, downloadReceipt, type Transaction } from '@/lib/payments';
import {
  ChevronLeft, Crown, Check, Infinity as InfinityIcon, BarChart3,
  Download, Cloud, Palette, Headphones, Sparkles, X, Smartphone, CreditCard,
  FileText, Shield, AlertCircle,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

type Plan = 'mensuel' | 'annuel' | 'vie';

export default function PremiumScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { profile, refreshProfile } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<Plan>('annuel');
  const [paymentMethod, setPaymentMethod] = useState('orange_money');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [receipt, setReceipt] = useState<Transaction | null>(null);
  const [settings, setSettings] = useState({
    premium_price_monthly: '2000',
    premium_price_yearly: '20000',
    premium_price_lifetime: '50000',
  });

  useEffect(() => {
    getAdminSettings().then(setSettings);
  }, []);

  const isPremium = profile?.is_premium && (!profile.premium_until || new Date(profile.premium_until) > new Date());

  const plans: { key: Plan; name: string; price: string; period: string; popular: boolean; savings?: string }[] = [
    { key: 'mensuel', name: 'Mensuel', price: settings.premium_price_monthly, period: '/mois', popular: false },
    { key: 'annuel', name: 'Annuel', price: settings.premium_price_yearly, period: '/an', popular: true, savings: 'Économisez 4 000 FCFA' },
    { key: 'vie', name: 'À vie', price: settings.premium_price_lifetime, period: 'une fois', popular: false, savings: 'Paiement unique' },
  ];

  const features = [
    { icon: InfinityIcon, title: 'Tontines illimitées', description: 'Créez et gérez autant de tontines que vous le souhaitez' },
    { icon: BarChart3, title: 'Rapports avancés', description: 'Statistiques détaillées et graphiques de performance' },
    { icon: Download, title: 'Export comptable', description: 'Exportez vos données en PDF et Excel' },
    { icon: Cloud, title: 'Sauvegarde cloud', description: 'Vos données sont sauvegardées automatiquement' },
    { icon: Palette, title: 'Personnalisation', description: 'Thèmes personnalisés et logos de tontine' },
    { icon: Headphones, title: 'Assistance prioritaire', description: 'Support client prioritaire 24/7' },
  ];

  const freeLimits = [
    '5 tontines maximum',
    'Rapports de base',
    'Export limité',
    'Pas de sauvegarde cloud',
    'Support standard',
  ];

  const methods = [
    { key: 'orange_money', label: 'Orange Money', icon: Smartphone, color: '#f97316' },
    { key: 'moov_money', label: 'Moov Money', icon: Smartphone, color: '#3b82f6' },
    { key: 'carte', label: 'Carte bancaire', icon: CreditCard, color: theme.primary[600] },
  ];

  async function handleSubscribe() {
    setError('');
    if (!profile) {
      setError('Vous devez être connecté');
      return;
    }
    setLoading(true);
    try {
      const result = await processPremiumPayment(profile.id, selectedPlan, paymentMethod as any);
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

      await refreshProfile();
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'abonnement');
    } finally {
      setLoading(false);
    }
  }

  function handleDownloadReceipt() {
    if (!receipt || !profile) return;
    downloadReceipt(receipt, profile.full_name, 'FasoTontine Admin');
  }

  if (success) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.successContainer}>
            <LinearGradient colors={[theme.primary[400], theme.primary[600]]} style={styles.successCircle}>
              <Check size={48} color="#ffffff" strokeWidth={3} />
            </LinearGradient>
            <ThemedText variant="heading" style={{ marginTop: 24, textAlign: 'center' }}>
              Premium activé!
            </ThemedText>
            <ThemedText variant="body" color={theme.subtext} style={{ marginTop: 8, textAlign: 'center' }}>
              Votre abonnement Premium est maintenant actif. Profitez de toutes les fonctionnalités!
            </ThemedText>

            {receipt && (
              <Card style={styles.receiptCard}>
                <View style={styles.receiptHeader}>
                  <FileText size={20} color={theme.primary[600]} />
                  <ThemedText variant="label">Facture {receipt.invoice_number}</ThemedText>
                </View>
                <View style={styles.receiptRow}>
                  <ThemedText variant="small" color={theme.subtext}>Montant</ThemedText>
                  <ThemedText variant="label">{new Intl.NumberFormat('fr-FR').format(receipt.amount)} FCFA</ThemedText>
                </View>
                <View style={styles.receiptRow}>
                  <ThemedText variant="small" color={theme.subtext}>Référence</ThemedText>
                  <ThemedText variant="small">{receipt.reference}</ThemedText>
                </View>
                <View style={styles.receiptRow}>
                  <ThemedText variant="small" color={theme.subtext}>Date</ThemedText>
                  <ThemedText variant="small">{new Date(receipt.created_at).toLocaleDateString('fr-FR')}</ThemedText>
                </View>
                <Button title="Télécharger le reçu" onPress={handleDownloadReceipt} variant="outline" icon={<Download size={18} color={theme.primary[600]} />} />
              </Card>
            )}

            <Button title="Continuer" onPress={() => router.back()} style={{ marginTop: 16 }} />
          </View>
        </ScrollView>
      </View>
    );
  }

  if (isPremium) {
    return (
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ChevronLeft size={24} color={theme.text} />
          </TouchableOpacity>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.hero}>
          <LinearGradient colors={[theme.secondary[400], theme.secondary[600]]} style={styles.crownCircle}>
            <Crown size={36} color="#ffffff" />
          </LinearGradient>
          <ThemedText variant="heading" style={styles.heroTitle}>
            Vous êtes Premium
          </ThemedText>
          <ThemedText variant="body" color={theme.subtext} style={styles.heroSubtitle}>
            Profitez de toutes les fonctionnalités de FasoTontine Premium
          </ThemedText>
          {profile?.premium_until && (
            <Badge label={`Actif jusqu'au ${new Date(profile.premium_until).toLocaleDateString('fr-FR')}`} variant="success" />
          )}
        </View>

        <View style={styles.featuresSection}>
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <Card key={i} style={styles.featureCard}>
                <View style={[styles.featureIcon, { backgroundColor: theme.primary[100] }]}>
                  <Icon size={22} color={theme.primary[600]} />
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText variant="label">{f.title}</ThemedText>
                  <ThemedText variant="small" color={theme.subtext}>{f.description}</ThemedText>
                </View>
                <View style={[styles.featureCheck, { backgroundColor: theme.primary[600] }]}>
                  <Check size={14} color="#ffffff" />
                </View>
              </Card>
            );
          })}
        </View>

        <View style={styles.spacer} />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} />
        </TouchableOpacity>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.hero}>
        <LinearGradient colors={[theme.secondary[400], theme.secondary[600]]} style={styles.crownCircle}>
          <Crown size={36} color="#ffffff" />
        </LinearGradient>
        <ThemedText variant="heading" style={styles.heroTitle}>
          FasoTontine Premium
        </ThemedText>
        <ThemedText variant="body" color={theme.subtext} style={styles.heroSubtitle}>
          Débloquez tout le potentiel de vos tontines
        </ThemedText>
      </View>

      <View style={styles.comparisonRow}>
        <View style={styles.comparisonCol}>
          <ThemedText variant="label" color={theme.muted} style={styles.comparisonTitle}>
            Gratuit
          </ThemedText>
          {freeLimits.map((label, i) => (
            <View key={i} style={styles.comparisonItem}>
              <View style={[styles.comparisonIcon, { backgroundColor: theme.error + '15' }]}>
                <X size={14} color={theme.error} />
              </View>
              <ThemedText variant="small" color={theme.subtext}>{label}</ThemedText>
            </View>
          ))}
        </View>

        <View style={[styles.comparisonCol, styles.comparisonColPremium]}>
          <View style={styles.premiumBadge}>
            <Sparkles size={14} color={theme.secondary[600]} />
            <ThemedText variant="small" color={theme.secondary[600]} style={{ fontWeight: '700' }}>
              PREMIUM
            </ThemedText>
          </View>
          {features.map((f, i) => (
            <View key={i} style={styles.comparisonItem}>
              <View style={[styles.comparisonIcon, { backgroundColor: theme.primary[100] }]}>
                <Check size={14} color={theme.primary[600]} />
              </View>
              <ThemedText variant="small" style={{ flex: 1 }}>{f.title}</ThemedText>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.featuresSection}>
        {features.map((f, i) => {
          const Icon = f.icon;
          return (
            <Card key={i} style={styles.featureCard}>
              <View style={[styles.featureIcon, { backgroundColor: theme.primary[100] }]}>
                <Icon size={22} color={theme.primary[600]} />
              </View>
              <View style={{ flex: 1 }}>
                <ThemedText variant="label">{f.title}</ThemedText>
                <ThemedText variant="small" color={theme.subtext}>{f.description}</ThemedText>
              </View>
              <View style={[styles.featureCheck, { backgroundColor: theme.primary[600] }]}>
                <Check size={14} color="#ffffff" />
              </View>
            </Card>
          );
        })}
      </View>

      <View style={styles.plansSection}>
        <ThemedText variant="subheading" style={styles.plansTitle}>
          Choisissez votre plan
        </ThemedText>
        {plans.map((plan) => (
          <TouchableOpacity
            key={plan.key}
            activeOpacity={0.8}
            onPress={() => setSelectedPlan(plan.key)}
          >
            <Card style={[
              styles.planCard,
              selectedPlan === plan.key && { borderColor: theme.secondary[500], borderWidth: 2 },
              plan.popular && selectedPlan !== plan.key && { borderColor: theme.border },
            ]}>
              {plan.popular && (
                <View style={styles.popularBadge}>
                  <Badge label="Populaire" variant="secondary" size="sm" />
                </View>
              )}
              <View style={styles.planHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {selectedPlan === plan.key && (
                    <View style={[styles.radioButton, { backgroundColor: theme.secondary[500] }]}>
                      <Check size={12} color="#ffffff" />
                    </View>
                  )}
                  <ThemedText variant="label">{plan.name}</ThemedText>
                </View>
                {plan.savings && (
                  <ThemedText variant="small" color={theme.secondary[600]} style={{ fontWeight: '600' }}>
                    {plan.savings}
                  </ThemedText>
                )}
              </View>
              <View style={styles.planPriceRow}>
                <ThemedText variant="heading" color={theme.primary[600]} style={{ fontSize: 24 }}>
                  {new Intl.NumberFormat('fr-FR').format(Number(plan.price))}
                </ThemedText>
                <ThemedText variant="small" color={theme.subtext}>
                  FCFA {plan.period}
                </ThemedText>
              </View>
            </Card>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.paymentSection}>
        <ThemedText variant="subheading" style={styles.plansTitle}>
          Méthode de paiement
        </ThemedText>
        <View style={styles.methodsList}>
          {methods.map((m) => {
            const Icon = m.icon;
            const selected = paymentMethod === m.key;
            return (
              <TouchableOpacity key={m.key} onPress={() => setPaymentMethod(m.key)}>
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
      </View>

      <Card style={styles.securityCard}>
        <Shield size={18} color={theme.primary[600]} />
        <ThemedText variant="small" color={theme.subtext} style={{ flex: 1 }}>
          Paiement sécurisé. Le bénéficiaire est configuré par l'administrateur de l'application. Une facture sera générée.
        </ThemedText>
      </Card>

      {error ? (
        <View style={[styles.errorBox, { backgroundColor: theme.error + '15' }]}>
          <AlertCircle size={16} color={theme.error} />
          <ThemedText variant="caption" color={theme.error} style={{ flex: 1, marginLeft: 8 }}>{error}</ThemedText>
        </View>
      ) : null}

      <Button
        title={`S'abonner - ${new Intl.NumberFormat('fr-FR').format(Number(plans.find(p => p.key === selectedPlan)?.price || 0))} FCFA`}
        onPress={handleSubscribe}
        loading={loading}
        icon={<Crown size={20} color="#ffffff" />}
      />

      <ThemedText variant="small" color={theme.muted} style={styles.disclaimer}>
        Paiement via Orange Money, Moov Money ou carte bancaire.
        Annulez à tout moment.
      </ThemedText>

      <View style={styles.spacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  backButton: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  hero: { alignItems: 'center', marginBottom: 32 },
  crownCircle: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  heroTitle: { marginBottom: 8 },
  heroSubtitle: { textAlign: 'center', paddingHorizontal: 20 },
  comparisonRow: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  comparisonCol: { flex: 1, gap: 10 },
  comparisonColPremium: { gap: 10 },
  comparisonTitle: { marginBottom: 4, fontWeight: '600' },
  premiumBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  comparisonItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  comparisonIcon: { width: 22, height: 22, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  featuresSection: { gap: 10, marginBottom: 32 },
  featureCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 0 },
  featureIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  featureCheck: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  plansSection: { marginBottom: 24 },
  plansTitle: { marginBottom: 16, textAlign: 'center' },
  planCard: { marginBottom: 12, position: 'relative' },
  popularBadge: { position: 'absolute', top: 12, right: 12 },
  planHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  radioButton: { width: 20, height: 20, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  planPriceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  paymentSection: { marginBottom: 24 },
  methodsList: { gap: 10 },
  methodCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 0 },
  methodIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  checkIcon: { width: 24, height: 24, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  securityCard: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 },
  errorBox: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, marginBottom: 16 },
  disclaimer: { textAlign: 'center', marginTop: 16, paddingHorizontal: 20 },
  spacer: { height: 20 },
  successContainer: { alignItems: 'center', paddingTop: 60 },
  successCircle: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center' },
  receiptCard: { width: '100%', marginTop: 24, gap: 12 },
  receiptHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  receiptRow: { flexDirection: 'row', justifyContent: 'space-between' },
});
