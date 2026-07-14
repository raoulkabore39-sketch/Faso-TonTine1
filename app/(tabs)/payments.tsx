import { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { supabase } from '@/lib/supabase';
import { formatFCFA, formatDate, paymentMethodLabels, statusLabels } from '@/lib/theme';
import { CreditCard, Smartphone, Banknote, FileText, Download, TrendingUp, TrendingDown, Wallet } from 'lucide-react-native';

type PaymentItem = {
  id: string;
  tontineName: string;
  amount: number;
  payment_method: string;
  status: string;
  due_date: string;
  paid_date: string | null;
};

export default function PaymentsScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [totalPaid, setTotalPaid] = useState(0);
  const [totalPending, setTotalPending] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'paid' | 'pending' | 'late'>('all');

  const loadData = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;

      const { data: memberships } = await supabase
        .from('tontine_members')
        .select('tontine_id')
        .eq('user_id', session.user.id);

      const tontineIds = (memberships || []).map((m: any) => m.tontine_id);

      if (tontineIds.length === 0) {
        setPayments([]);
        return;
      }

      const { data: tontines } = await supabase
        .from('tontines')
        .select('id, name')
        .in('id', tontineIds);

      const tontineMap = new Map((tontines || []).map((t: any) => [t.id, t.name]));

      const { data: memberRecords } = await supabase
        .from('tontine_members')
        .select('id, tontine_id')
        .eq('user_id', session.user.id);

      const memberIds = (memberRecords || []).map((m: any) => m.id);

      const { data: contributions } = await supabase
        .from('contributions')
        .select('*')
        .in('member_id', memberIds.length > 0 ? memberIds : ['00000000-0000-0000-0000-000000000000'])
        .order('due_date', { ascending: false });

      const items = (contributions || []).map((c: any) => ({
        id: c.id,
        tontineName: tontineMap.get(c.tontine_id) || 'Tontine',
        amount: Number(c.amount),
        payment_method: c.payment_method,
        status: c.status,
        due_date: c.due_date,
        paid_date: c.paid_date,
      }));

      setPayments(items);
      setTotalPaid(items.filter((p) => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0));
      setTotalPending(items.filter((p) => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0));
    } catch (err) {
      console.error('Payments load error:', err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getPaymentIcon = (method: string) => {
    switch (method) {
      case 'orange_money':
      case 'moov_money':
        return <Smartphone size={18} color={theme.primary[600]} />;
      case 'carte':
        return <CreditCard size={18} color={theme.primary[600]} />;
      default:
        return <Banknote size={18} color={theme.primary[600]} />;
    }
  };

  const filteredPayments = filter === 'all' ? payments : payments.filter((p) => p.status === filter);

  const filters: { key: typeof filter; label: string }[] = [
    { key: 'all', label: 'Tout' },
    { key: 'paid', label: 'Payés' },
    { key: 'pending', label: 'En attente' },
    { key: 'late', label: 'En retard' },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary[600]]} />}
    >
      <View style={styles.header}>
        <ThemedText variant="heading">Paiements</ThemedText>
        <ThemedText variant="body" color={theme.subtext}>
          Historique des cotisations
        </ThemedText>
      </View>

      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <View style={[styles.statIconBox, { backgroundColor: theme.primary[100] }]}>
            <TrendingUp size={20} color={theme.primary[600]} />
          </View>
          <ThemedText variant="subheading" style={styles.statValue} numberOfLines={1}>
            {formatFCFA(totalPaid)}
          </ThemedText>
          <ThemedText variant="small" color={theme.subtext}>Total payé</ThemedText>
        </Card>
        <Card style={styles.statCard}>
          <View style={[styles.statIconBox, { backgroundColor: theme.secondary[100] }]}>
            <TrendingDown size={20} color={theme.secondary[600]} />
          </View>
          <ThemedText variant="subheading" style={styles.statValue} numberOfLines={1}>
            {formatFCFA(totalPending)}
          </ThemedText>
          <ThemedText variant="small" color={theme.subtext}>En attente</ThemedText>
        </Card>
      </View>

      <View style={styles.paymentMethods}>
        <ThemedText variant="label" color={theme.subtext} style={styles.sectionLabel}>
          Méthodes de paiement
        </ThemedText>
        <View style={styles.methodRow}>
          <Card style={styles.methodCard}>
            <View style={[styles.methodIcon, { backgroundColor: '#f97316' }]}>
              <Smartphone size={20} color="#ffffff" />
            </View>
            <ThemedText variant="small">Orange Money</ThemedText>
          </Card>
          <Card style={styles.methodCard}>
            <View style={[styles.methodIcon, { backgroundColor: '#3b82f6' }]}>
              <Smartphone size={20} color="#ffffff" />
            </View>
            <ThemedText variant="small">Moov Money</ThemedText>
          </Card>
          <Card style={styles.methodCard}>
            <View style={[styles.methodIcon, { backgroundColor: theme.primary[600] }]}>
              <CreditCard size={20} color="#ffffff" />
            </View>
            <ThemedText variant="small">Carte</ThemedText>
          </Card>
          <Card style={styles.methodCard}>
            <View style={[styles.methodIcon, { backgroundColor: theme.subtext }]}>
              <Banknote size={20} color="#ffffff" />
            </View>
            <ThemedText variant="small">Manuel</ThemedText>
          </Card>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
        {filters.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[
              styles.filterChip,
              {
                backgroundColor: filter === f.key ? theme.primary[600] : theme.card,
                borderColor: filter === f.key ? theme.primary[600] : theme.border,
              },
            ]}
            onPress={() => setFilter(f.key)}
          >
            <ThemedText variant="small" color={filter === f.key ? '#ffffff' : theme.subtext}>
              {f.label}
            </ThemedText>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <ThemedText variant="subheading">Historique</ThemedText>
        <TouchableOpacity style={styles.exportButton}>
          <Download size={16} color={theme.primary[600]} />
          <ThemedText variant="small" color={theme.primary[600]}>Exporter</ThemedText>
        </TouchableOpacity>
      </View>

      {filteredPayments.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Wallet size={40} color={theme.muted} />
          <ThemedText variant="body" color={theme.subtext}>
            Aucun paiement à afficher
          </ThemedText>
        </Card>
      ) : (
        <Card noPadding style={styles.paymentsCard}>
          {filteredPayments.map((p, i) => (
            <View
              key={p.id}
              style={[
                styles.paymentItem,
                i < filteredPayments.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.divider },
              ]}
            >
              <View style={[styles.paymentIcon, { backgroundColor: theme.primary[100] }]}>
                {getPaymentIcon(p.payment_method)}
              </View>
              <View style={styles.paymentInfo}>
                <ThemedText variant="label" numberOfLines={1}>{p.tontineName}</ThemedText>
                <ThemedText variant="small" color={theme.subtext}>
                  {paymentMethodLabels[p.payment_method] || p.payment_method} - {formatDate(p.due_date)}
                </ThemedText>
              </View>
              <View style={styles.paymentRight}>
                <ThemedText variant="label" color={p.status === 'paid' ? theme.primary[600] : theme.subtext}>
                  {formatFCFA(p.amount)}
                </ThemedText>
                <Badge
                  label={statusLabels[p.status] || p.status}
                  variant={p.status === 'paid' ? 'success' : p.status === 'pending' ? 'warning' : 'error'}
                  size="sm"
                />
              </View>
            </View>
          ))}
        </Card>
      )}

      <View style={styles.spacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20 },
  header: { marginBottom: 24 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statCard: { flex: 1 },
  statIconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  statValue: { marginBottom: 4 },
  paymentMethods: { marginBottom: 24 },
  sectionLabel: { marginBottom: 12 },
  methodRow: { flexDirection: 'row', gap: 8 },
  methodCard: { flex: 1, alignItems: 'center', paddingVertical: 14, gap: 8 },
  methodIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  filterRow: { flexDirection: 'row', marginBottom: 20, maxHeight: 40 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, marginRight: 8 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  exportButton: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  emptyCard: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, gap: 12 },
  paymentsCard: {},
  paymentItem: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  paymentIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  paymentInfo: { flex: 1 },
  paymentRight: { alignItems: 'flex-end', gap: 4 },
  spacer: { height: 20 },
});
