import { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { supabase } from '@/lib/supabase';
import { formatFCFA, formatDate, timeAgo, categoryLabels, frequencyLabels } from '@/lib/theme';
import { LinearGradient } from 'expo-linear-gradient';
import { Wallet, Users, TrendingUp, Calendar, Plus, ArrowRight, Bell, ChevronRight, PiggyBank } from 'lucide-react-native';

const { width } = Dimensions.get('window');

type DashboardData = {
  totalSaved: number;
  tontineCount: number;
  nextPayment: { tontineName: string; amount: number; dueDate: string } | null;
  recentActivities: { id: string; title: string; subtitle: string; time: string; type: string }[];
  tontines: { id: string; name: string; category: string; members: number; amount: number; frequency: string; status: string }[];
  unreadCount: number;
};

export default function DashboardScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { profile } = useAuth();
  const [data, setData] = useState<DashboardData>({
    totalSaved: 0,
    tontineCount: 0,
    nextPayment: null,
    recentActivities: [],
    tontines: [],
    unreadCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;

      const { data: memberships } = await supabase
        .from('tontine_members')
        .select('tontine_id, tontine_id')
        .eq('user_id', session.user.id)
        .eq('status', 'active');

      const tontineIds = (memberships || []).map((m: any) => m.tontine_id);

      let tontinesData: any[] = [];
      if (tontineIds.length > 0) {
        const { data: tontinesResult } = await supabase
          .from('tontines')
          .select('id, name, category, contribution_amount, frequency, status, max_participants')
          .in('id', tontineIds)
          .order('created_at', { ascending: false });
        tontinesData = tontinesResult || [];
      }

      const memberCounts = await Promise.all(
        tontinesData.map(async (t) => {
          const { count } = await supabase
            .from('tontine_members')
            .select('*', { count: 'exact', head: true })
            .eq('tontine_id', t.id)
            .eq('status', 'active');
          return { tontineId: t.id, count: count || 0 };
        })
      );
      const memberCountMap = new Map(memberCounts.map((m) => [m.tontineId, m.count]));

      const totalSaved = tontinesData.reduce((sum: number, t: any) => sum + Number(t.contribution_amount || 0), 0);

      const { data: contributions } = await supabase
        .from('contributions')
        .select('id, amount, status, due_date, paid_date, tontine_id, tontine_id')
        .in('tontine_id', tontineIds.length > 0 ? tontineIds : ['00000000-0000-0000-0000-000000000000'])
        .order('due_date', { ascending: true })
        .limit(5);

      let nextPayment: DashboardData['nextPayment'] = null;
      if (contributions && contributions.length > 0) {
        const next = contributions.find((c: any) => c.status === 'pending');
        if (next) {
          const tontine = tontinesData.find((t: any) => t.id === next.tontine_id);
          nextPayment = {
            tontineName: tontine?.name || 'Tontine',
            amount: Number(next.amount),
            dueDate: next.due_date,
          };
        }
      }

      const { count: unreadCount } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', session.user.id)
        .eq('read', false);

      const recentActivities = (contributions || []).map((c: any) => {
        const tontine = tontinesData.find((t: any) => t.id === c.tontine_id);
        return {
          id: c.id,
          title: c.status === 'paid' ? 'Paiement effectué' : 'Versement en attente',
          subtitle: `${tontine?.name || 'Tontine'} - ${formatFCFA(Number(c.amount))}`,
          time: c.paid_date || c.due_date,
          type: c.status,
        };
      });

      setData({
        totalSaved,
        tontineCount: tontinesData.length,
        nextPayment,
        recentActivities,
        tontines: tontinesData.map((t: any) => ({
          id: t.id,
          name: t.name,
          category: t.category,
          members: memberCountMap.get(t.id) || 0,
          amount: Number(t.contribution_amount),
          frequency: t.frequency,
          status: t.status,
        })),
        unreadCount: unreadCount || 0,
      });
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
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

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary[600]]} />}
    >
      <View style={styles.header}>
        <View>
          <ThemedText variant="caption" color={theme.subtext}>
            Bienvenue
          </ThemedText>
          <ThemedText variant="subheading">
            {profile?.full_name || 'Utilisateur'} 👋
          </ThemedText>
        </View>
        <TouchableOpacity
          style={[styles.bellButton, { backgroundColor: theme.card, borderColor: theme.border }]}
          onPress={() => router.push('/(tabs)/notifications')}
        >
          <Bell size={20} color={theme.text} />
          {data.unreadCount > 0 && (
            <View style={styles.badgeDot}>
              <ThemedText variant="small" color="#ffffff" style={styles.badgeText}>
                {data.unreadCount}
              </ThemedText>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <LinearGradient
        colors={[theme.primary[600], theme.primary[800]]}
        style={styles.balanceCard}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.balanceHeader}>
          <View style={styles.balanceIconContainer}>
            <Wallet size={22} color="#ffffff" />
          </View>
          <ThemedText variant="label" color={theme.primary[100]}>
            Solde total épargné
          </ThemedText>
        </View>
        <ThemedText variant="heading" color="#ffffff" style={styles.balanceAmount}>
          {formatFCFA(data.totalSaved)}
        </ThemedText>
        <View style={styles.balanceFooter}>
          <View style={styles.balanceItem}>
            <Users size={16} color={theme.primary[200]} />
            <ThemedText variant="label" color={theme.primary[100]}>
              {data.tontineCount} Tontines
            </ThemedText>
          </View>
          <View style={styles.balanceItem}>
            <TrendingUp size={16} color={theme.primary[200]} />
            <ThemedText variant="label" color={theme.primary[100]}>
              {data.tontineCount} actives
            </ThemedText>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <View style={[styles.statIconBox, { backgroundColor: theme.primary[100] }]}>
            <PiggyBank size={20} color={theme.primary[600]} />
          </View>
          <ThemedText variant="subheading" style={styles.statValue}>
            {formatFCFA(data.totalSaved)}
          </ThemedText>
          <ThemedText variant="small" color={theme.subtext}>
            Total épargné
          </ThemedText>
        </Card>
        <Card style={styles.statCard}>
          <View style={[styles.statIconBox, { backgroundColor: theme.secondary[100] }]}>
            <Calendar size={20} color={theme.secondary[600]} />
          </View>
          <ThemedText variant="subheading" style={styles.statValue} numberOfLines={1}>
            {data.nextPayment ? formatFCFA(data.nextPayment.amount) : '—'}
          </ThemedText>
          <ThemedText variant="small" color={theme.subtext} numberOfLines={1}>
            {data.nextPayment ? formatDate(data.nextPayment.dueDate) : 'Aucun versement'}
          </ThemedText>
        </Card>
      </View>

      <View style={styles.sectionHeader}>
        <ThemedText variant="subheading">Mes tontines</ThemedText>
        <TouchableOpacity onPress={() => router.push('/(tabs)/tontines')} style={styles.seeAll}>
          <ThemedText variant="small" color={theme.primary[600]}>
            Voir tout
          </ThemedText>
          <ChevronRight size={16} color={theme.primary[600]} />
        </TouchableOpacity>
      </View>

      {data.tontines.length === 0 && !loading ? (
        <Card style={styles.emptyCard}>
          <Users size={40} color={theme.muted} />
          <ThemedText variant="body" color={theme.subtext} style={styles.emptyText}>
            Aucune tontine pour le moment
          </ThemedText>
          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: theme.primary[600] }]}
            onPress={() => router.push('/tontine/create')}
          >
            <Plus size={18} color="#ffffff" />
            <ThemedText variant="label" color="#ffffff">
              Créer une tontine
            </ThemedText>
          </TouchableOpacity>
        </Card>
      ) : (
        <View style={styles.tontineList}>
          {data.tontines.slice(0, 3).map((t) => (
            <TouchableOpacity key={t.id} onPress={() => router.push(`/tontine/${t.id}`)}>
              <Card style={styles.tontineCard}>
                <View style={styles.tontineHeader}>
                  <View style={[styles.tontineIcon, { backgroundColor: theme.primary[100] }]}>
                    <Users size={20} color={theme.primary[600]} />
                  </View>
                  <View style={styles.tontineInfo}>
                    <ThemedText variant="label" numberOfLines={1}>{t.name}</ThemedText>
                    <ThemedText variant="small" color={theme.subtext}>
                      {categoryLabels[t.category] || t.category} - {t.members} membres
                    </ThemedText>
                  </View>
                  <Badge
                    label={t.status === 'active' ? 'Active' : t.status}
                    variant={t.status === 'active' ? 'success' : 'neutral'}
                    size="sm"
                  />
                </View>
                <View style={styles.tontineFooter}>
                  <ThemedText variant="caption" color={theme.subtext}>
                    {formatFCFA(t.amount)} / {frequencyLabels[t.frequency] || t.frequency}
                  </ThemedText>
                  <ArrowRight size={16} color={theme.primary[600]} />
                </View>
              </Card>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.sectionHeader}>
        <ThemedText variant="subheading">Activités récentes</ThemedText>
      </View>

      {data.recentActivities.length === 0 ? (
        <Card style={styles.emptyCard}>
          <ThemedText variant="body" color={theme.subtext}>
            Aucune activité récente
          </ThemedText>
        </Card>
      ) : (
        <Card noPadding style={styles.activityCard}>
          {data.recentActivities.map((activity, i) => (
            <View
              key={activity.id}
              style={[
                styles.activityItem,
                i < data.recentActivities.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.divider },
              ]}
            >
              <View
                style={[
                  styles.activityDot,
                  { backgroundColor: activity.type === 'paid' ? theme.primary[500] : theme.secondary[400] },
                ]}
              />
              <View style={styles.activityContent}>
                <ThemedText variant="label">{activity.title}</ThemedText>
                <ThemedText variant="small" color={theme.subtext}>
                  {activity.subtitle}
                </ThemedText>
              </View>
              <ThemedText variant="small" color={theme.muted}>
                {timeAgo(activity.time)}
              </ThemedText>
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  bellButton: {
    width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', borderWidth: 1, position: 'relative',
  },
  badgeDot: {
    position: 'absolute', top: -2, right: -2, backgroundColor: '#ef4444', minWidth: 18, height: 18, borderRadius: 9,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: '#ffffff',
  },
  badgeText: { fontSize: 10, fontWeight: '700' },
  balanceCard: { borderRadius: 20, padding: 24, marginBottom: 20 },
  balanceHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  balanceIconContainer: { opacity: 0.9 },
  balanceAmount: { fontSize: 32, marginBottom: 16 },
  balanceFooter: { flexDirection: 'row', gap: 20 },
  balanceItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statCard: { flex: 1 },
  statIconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  statValue: { marginBottom: 4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  seeAll: { flexDirection: 'row', alignItems: 'center' },
  emptyCard: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, gap: 12 },
  emptyText: { textAlign: 'center' },
  createButton: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12 },
  tontineList: { gap: 12 },
  tontineCard: { marginBottom: 0 },
  tontineHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  tontineIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  tontineInfo: { flex: 1 },
  tontineFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  activityCard: {},
  activityItem: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  activityDot: { width: 10, height: 10, borderRadius: 5 },
  activityContent: { flex: 1 },
  spacer: { height: 20 },
});
