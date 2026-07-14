import { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { supabase } from '@/lib/supabase';
import { formatFCFA, formatDate, timeAgo, statusLabels, paymentMethodLabels } from '@/lib/theme';
import {
  ChevronLeft, BarChart3, Download, FileText, TrendingUp, TrendingDown,
  Wallet, Users, Calendar, AlertTriangle, CreditCard, PiggyBank,
} from 'lucide-react-native';

export default function ReportsScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { profile } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [contributions, setContributions] = useState<any[]>([]);
  const [penalties, setPenalties] = useState<any[]>([]);
  const [tontines, setTontines] = useState<any[]>([]);
  const [totalPaid, setTotalPaid] = useState(0);
  const [totalPending, setTotalPending] = useState(0);
  const [totalPenalties, setTotalPenalties] = useState(0);

  const loadData = useCallback(async () => {
    if (!profile) return;
    try {
      const { data: memberships } = await supabase
        .from('tontine_members')
        .select('tontine_id, id')
        .eq('user_id', profile.id);

      const tontineIds = (memberships || []).map((m: any) => m.tontine_id);
      const memberIds = (memberships || []).map((m: any) => m.id);

      const { data: tontinesData } = await supabase
        .from('tontines')
        .select('id, name, contribution_amount, frequency, status')
        .in('id', tontineIds.length > 0 ? tontineIds : ['00000000-0000-0000-0000-000000000000']);
      setTontines(tontinesData || []);

      const { data: contribData } = await supabase
        .from('contributions')
        .select('*')
        .in('member_id', memberIds.length > 0 ? memberIds : ['00000000-0000-0000-0000-000000000000'])
        .order('due_date', { ascending: false });
      setContributions(contribData || []);

      const paid = (contribData || []).filter((c: any) => c.status === 'paid');
      const pending = (contribData || []).filter((c: any) => c.status === 'pending');
      setTotalPaid(paid.reduce((sum: number, c: any) => sum + Number(c.amount), 0));
      setTotalPending(pending.reduce((sum: number, c: any) => sum + Number(c.amount), 0));

      const { data: penaltyData } = await supabase
        .from('penalties')
        .select('*')
        .in('tontine_id', tontineIds.length > 0 ? tontineIds : ['00000000-0000-0000-0000-000000000000'])
        .order('created_at', { ascending: false });
      setPenalties(penaltyData || []);
      setTotalPenalties((penaltyData || []).reduce((sum: number, p: any) => sum + Number(p.amount), 0));
    } catch (err) {
      console.error('Reports load error:', err);
    } finally {
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const exportData = (format: 'pdf' | 'excel') => {
    if (Platform.OS === 'web') {
      const csv = [
        'Tontine,Montant,Statut,Méthode,Date',
        ...contributions.map((c) => {
          const t = tontines.find((t) => t.id === c.tontine_id);
          return `${t?.name || ''},${c.amount},${c.status},${c.payment_method || ''},${c.due_date}`;
        }),
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fasotontine_rapport.${format === 'pdf' ? 'csv' : 'csv'}`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary[600]]} />}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} />
        </TouchableOpacity>
        <ThemedText variant="subheading">Rapports</ThemedText>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.statsGrid}>
        <Card style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: theme.primary[100] }]}>
            <TrendingUp size={20} color={theme.primary[600]} />
          </View>
          <ThemedText variant="small" color={theme.subtext}>Total payé</ThemedText>
          <ThemedText variant="subheading" color={theme.primary[600]} style={{ fontSize: 16 }}>
            {formatFCFA(totalPaid)}
          </ThemedText>
        </Card>
        <Card style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: theme.secondary[100] }]}>
            <TrendingDown size={20} color={theme.secondary[600]} />
          </View>
          <ThemedText variant="small" color={theme.subtext}>En attente</ThemedText>
          <ThemedText variant="subheading" color={theme.secondary[600]} style={{ fontSize: 16 }}>
            {formatFCFA(totalPending)}
          </ThemedText>
        </Card>
        <Card style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: theme.error + '20' }]}>
            <AlertTriangle size={20} color={theme.error} />
          </View>
          <ThemedText variant="small" color={theme.subtext}>Pénalités</ThemedText>
          <ThemedText variant="subheading" color={theme.error} style={{ fontSize: 16 }}>
            {formatFCFA(totalPenalties)}
          </ThemedText>
        </Card>
        <Card style={styles.statCard}>
          <View style={[styles.statIcon, { backgroundColor: theme.info + '20' }]}>
            <Users size={20} color={theme.info} />
          </View>
          <ThemedText variant="small" color={theme.subtext}>Tontines</ThemedText>
          <ThemedText variant="subheading" color={theme.info} style={{ fontSize: 16 }}>
            {tontines.length}
          </ThemedText>
        </Card>
      </View>

      <View style={styles.exportRow}>
        <Button title="Export PDF" onPress={() => exportData('pdf')} variant="outline" icon={<FileText size={18} color={theme.primary[600]} />} style={{ flex: 1 } as any} />
        <Button title="Export Excel" onPress={() => exportData('excel')} variant="outline" icon={<Download size={18} color={theme.primary[600]} />} style={{ flex: 1 } as any} />
      </View>

      <View style={styles.section}>
        <ThemedText variant="subheading" style={styles.sectionTitle}>
          Historique des paiements
        </ThemedText>
        {contributions.length === 0 ? (
          <Card style={styles.emptyCard}>
            <CreditCard size={32} color={theme.muted} />
            <ThemedText variant="body" color={theme.subtext}>Aucun paiement</ThemedText>
          </Card>
        ) : (
          <Card noPadding>
            {contributions.slice(0, 10).map((c, i) => {
              const tontine = tontines.find((t) => t.id === c.tontine_id);
              return (
                <View
                  key={c.id}
                  style={[
                    styles.tableRow,
                    i < Math.min(contributions.length, 10) - 1 && { borderBottomWidth: 1, borderBottomColor: theme.divider },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <ThemedText variant="small" numberOfLines={1}>{tontine?.name || 'Tontine'}</ThemedText>
                    <ThemedText variant="small" color={theme.muted}>
                      {paymentMethodLabels[c.payment_method] || c.payment_method}
                    </ThemedText>
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <ThemedText variant="small" color={theme.subtext}>{formatDate(c.due_date)}</ThemedText>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <ThemedText variant="label" color={c.status === 'paid' ? theme.primary[600] : theme.subtext}>
                      {formatFCFA(Number(c.amount))}
                    </ThemedText>
                    <Badge label={statusLabels[c.status] || c.status} variant={c.status === 'paid' ? 'success' : 'warning'} size="sm" />
                  </View>
                </View>
              );
            })}
          </Card>
        )}
      </View>

      <View style={styles.section}>
        <ThemedText variant="subheading" style={styles.sectionTitle}>
          Pénalités
        </ThemedText>
        {penalties.length === 0 ? (
          <Card style={styles.emptyCard}>
            <AlertTriangle size={32} color={theme.muted} />
            <ThemedText variant="body" color={theme.subtext}>Aucune pénalité</ThemedText>
          </Card>
        ) : (
          <Card noPadding>
            {penalties.map((p, i) => (
              <View
                key={p.id}
                style={[
                  styles.tableRow,
                  i < penalties.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.divider },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <ThemedText variant="small">{p.reason || 'Retard de paiement'}</ThemedText>
                  <ThemedText variant="small" color={theme.muted}>{timeAgo(p.created_at)}</ThemedText>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <ThemedText variant="label" color={theme.error}>
                    {formatFCFA(Number(p.amount))}
                  </ThemedText>
                  <Badge label={statusLabels[p.status] || p.status} variant="warning" size="sm" />
                </View>
              </View>
            ))}
          </Card>
        )}
      </View>

      <View style={styles.section}>
        <ThemedText variant="subheading" style={styles.sectionTitle}>
          Rapport financier par tontine
        </ThemedText>
        {tontines.length === 0 ? (
          <Card style={styles.emptyCard}>
            <BarChart3 size={32} color={theme.muted} />
            <ThemedText variant="body" color={theme.subtext}>Aucune tontine</ThemedText>
          </Card>
        ) : (
          <View style={styles.tontineReports}>
            {tontines.map((t) => {
              const tContribs = contributions.filter((c) => c.tontine_id === t.id);
              const tPaid = tContribs.filter((c) => c.status === 'paid').reduce((sum: number, c: any) => sum + Number(c.amount), 0);
              const tPending = tContribs.filter((c) => c.status === 'pending').reduce((sum: number, c: any) => sum + Number(c.amount), 0);
              return (
                <Card key={t.id} style={styles.tontineReport}>
                  <View style={styles.tontineReportHeader}>
                    <View style={[styles.tontineReportIcon, { backgroundColor: theme.primary[100] }]}>
                      <Wallet size={18} color={theme.primary[600]} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <ThemedText variant="label" numberOfLines={1}>{t.name}</ThemedText>
                      <ThemedText variant="small" color={theme.subtext}>
                        {formatFCFA(Number(t.contribution_amount))} / cycle
                      </ThemedText>
                    </View>
                    <Badge label={statusLabels[t.status] || t.status} variant={t.status === 'active' ? 'success' : 'neutral'} size="sm" />
                  </View>
                  <View style={[styles.tontineReportStats, { borderTopColor: theme.divider }]}>
                    <View style={styles.tontineReportStat}>
                      <ThemedText variant="small" color={theme.muted}>Payé</ThemedText>
                      <ThemedText variant="label" color={theme.primary[600]}>{formatFCFA(tPaid)}</ThemedText>
                    </View>
                    <View style={styles.tontineReportStat}>
                      <ThemedText variant="small" color={theme.muted}>En attente</ThemedText>
                      <ThemedText variant="label" color={theme.secondary[600]}>{formatFCFA(tPending)}</ThemedText>
                    </View>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.spacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  backButton: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  statCard: { width: '48%', flexGrow: 1, gap: 4, padding: 14 },
  statIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  exportRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  section: { marginBottom: 24 },
  sectionTitle: { marginBottom: 12 },
  emptyCard: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, gap: 12 },
  tableRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 8 },
  tontineReports: { gap: 10 },
  tontineReport: { gap: 0 },
  tontineReportHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  tontineReportIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  tontineReportStats: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 12, borderTopWidth: 1, gap: 8 },
  tontineReportStat: { alignItems: 'center' },
  spacer: { height: 20 },
});
