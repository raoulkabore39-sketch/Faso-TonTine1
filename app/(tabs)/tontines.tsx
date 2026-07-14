import { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { supabase } from '@/lib/supabase';
import { formatFCFA, categoryLabels, frequencyLabels, statusLabels } from '@/lib/theme';
import { Plus, Search, Users, ArrowRight, LogIn, Filter } from 'lucide-react-native';

type TontineItem = {
  id: string;
  name: string;
  description: string;
  category: string;
  contribution_amount: number;
  frequency: string;
  status: string;
  memberCount: number;
  maxParticipants: number;
};

export default function TontinesScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [tontines, setTontines] = useState<TontineItem[]>([]);
  const [filtered, setFiltered] = useState<TontineItem[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'active' | 'suspended' | 'archived'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;

      const { data: memberships } = await supabase
        .from('tontine_members')
        .select('tontine_id')
        .eq('user_id', session.user.id);

      const tontineIds = (memberships || []).map((m: any) => m.tontine_id);

      let tontinesData: any[] = [];
      if (tontineIds.length > 0) {
        const { data: tontinesResult } = await supabase
          .from('tontines')
          .select('*')
          .in('id', tontineIds)
          .order('created_at', { ascending: false });
        tontinesData = tontinesResult || [];
      }

      const items = await Promise.all(
        tontinesData.map(async (t) => {
          const { count } = await supabase
            .from('tontine_members')
            .select('*', { count: 'exact', head: true })
            .eq('tontine_id', t.id)
            .eq('status', 'active');
          return {
            id: t.id,
            name: t.name,
            description: t.description || '',
            category: t.category,
            contribution_amount: Number(t.contribution_amount),
            frequency: t.frequency,
            status: t.status,
            memberCount: count || 0,
            maxParticipants: t.max_participants,
          };
        })
      );

      setTontines(items);
      setFiltered(items);
    } catch (err) {
      console.error('Tontines load error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    let result = tontines;
    if (search) {
      result = result.filter((t) => t.name.toLowerCase().includes(search.toLowerCase()));
    }
    if (filter !== 'all') {
      result = result.filter((t) => t.status === filter);
    }
    setFiltered(result);
  }, [search, filter, tontines]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const filters: { key: typeof filter; label: string }[] = [
    { key: 'all', label: 'Toutes' },
    { key: 'active', label: 'Actives' },
    { key: 'suspended', label: 'Suspendues' },
    { key: 'archived', label: 'Archivées' },
  ];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary[600]]} />}
    >
      <View style={styles.header}>
        <ThemedText variant="heading">Mes Tontines</ThemedText>
        <ThemedText variant="body" color={theme.subtext}>
          {tontines.length} tontine{tontines.length > 1 ? 's' : ''}
        </ThemedText>
      </View>

      <View style={[styles.searchContainer, { backgroundColor: theme.input, borderColor: theme.border }]}>
        <Search size={20} color={theme.muted} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="Rechercher une tontine..."
          placeholderTextColor={theme.muted}
          value={search}
          onChangeText={setSearch}
        />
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
            <ThemedText
              variant="small"
              color={filter === f.key ? '#ffffff' : theme.subtext}
            >
              {f.label}
            </ThemedText>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.actions}>
        <Button title="Créer une tontine" onPress={() => router.push('/tontine/create')} icon={<Plus size={20} color="#ffffff" />} />
        <Button title="Rejoindre via code" onPress={() => router.push('/tontine/join')} variant="outline" icon={<LogIn size={20} color={theme.primary[600]} />} />
      </View>

      {filtered.length === 0 && !loading ? (
        <Card style={styles.emptyCard}>
          <Users size={48} color={theme.muted} />
          <ThemedText variant="body" color={theme.subtext} style={styles.emptyText}>
            {search ? 'Aucune tontine trouvée' : 'Aucune tontine pour le moment'}
          </ThemedText>
          {!search && (
            <ThemedText variant="small" color={theme.muted}>
              Créez ou rejoignez une tontine pour commencer
            </ThemedText>
          )}
        </Card>
      ) : (
        <View style={styles.tontineList}>
          {filtered.map((t) => (
            <TouchableOpacity key={t.id} onPress={() => router.push(`/tontine/${t.id}`)}>
              <Card style={styles.tontineCard}>
                <View style={styles.tontineHeader}>
                  <View style={[styles.tontineIcon, { backgroundColor: theme.primary[100] }]}>
                    <Users size={22} color={theme.primary[600]} />
                  </View>
                  <View style={styles.tontineInfo}>
                    <ThemedText variant="label" numberOfLines={1}>{t.name}</ThemedText>
                    <ThemedText variant="small" color={theme.subtext}>
                      {categoryLabels[t.category] || t.category}
                    </ThemedText>
                  </View>
                  <Badge
                    label={statusLabels[t.status] || t.status}
                    variant={t.status === 'active' ? 'success' : t.status === 'suspended' ? 'warning' : 'neutral'}
                    size="sm"
                  />
                </View>

                {t.description ? (
                  <ThemedText variant="caption" color={theme.subtext} style={styles.description} numberOfLines={2}>
                    {t.description}
                  </ThemedText>
                ) : null}

                <View style={[styles.tontineFooter, { borderTopColor: theme.divider }]}>
                  <View style={styles.footerItem}>
                    <ThemedText variant="small" color={theme.muted}>Cotisation</ThemedText>
                    <ThemedText variant="label" color={theme.primary[600]}>
                      {formatFCFA(t.contribution_amount)}
                    </ThemedText>
                  </View>
                  <View style={styles.footerItem}>
                    <ThemedText variant="small" color={theme.muted}>Fréquence</ThemedText>
                    <ThemedText variant="label">
                      {frequencyLabels[t.frequency] || t.frequency}
                    </ThemedText>
                  </View>
                  <View style={styles.footerItem}>
                    <ThemedText variant="small" color={theme.muted}>Membres</ThemedText>
                    <ThemedText variant="label">
                      {t.memberCount}/{t.maxParticipants}
                    </ThemedText>
                  </View>
                  <ArrowRight size={18} color={theme.primary[600]} />
                </View>
              </Card>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <View style={styles.spacer} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20 },
  header: { marginBottom: 20 },
  searchContainer: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, borderRadius: 12, borderWidth: 1.5, minHeight: 50, marginBottom: 16,
  },
  searchInput: { flex: 1, fontSize: 16, marginLeft: 10, paddingVertical: 12 },
  filterRow: { flexDirection: 'row', marginBottom: 20, maxHeight: 40 },
  filterChip: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, marginRight: 8,
  },
  actions: { gap: 12, marginBottom: 24 },
  emptyCard: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, gap: 12 },
  emptyText: { textAlign: 'center' },
  tontineList: { gap: 12 },
  tontineCard: { marginBottom: 0 },
  tontineHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  tontineIcon: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  tontineInfo: { flex: 1 },
  description: { marginBottom: 12 },
  tontineFooter: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, borderTopWidth: 1, gap: 8,
  },
  footerItem: { flex: 1 },
  spacer: { height: 20 },
});
