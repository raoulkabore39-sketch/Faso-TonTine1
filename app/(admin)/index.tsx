import { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { supabase } from '@/lib/supabase';
import { formatFCFA, formatDate, timeAgo, statusLabels, paymentMethodLabels } from '@/lib/theme';
import { getAdminSettings, updateAdminSetting, type AdminSettings } from '@/lib/payments';
import {
  LayoutDashboard, Users, CreditCard, Wallet, Settings, BarChart3, Crown,
  Search, ChevronRight, ShieldCheck, TrendingUp, TrendingDown, AlertCircle,
  Smartphone, Check, Ban, UserCheck, FileText, PiggyBank, LogOut,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

type Tab = 'overview' | 'users' | 'tontines' | 'transactions' | 'premium' | 'settings';

export default function AdminDashboard() {
  const router = useRouter();
  const { theme } = useTheme();
  const { profile, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [refreshing, setRefreshing] = useState(false);

  const tabs: { key: Tab; label: string; icon: any }[] = [
    { key: 'overview', label: 'Aperçu', icon: LayoutDashboard },
    { key: 'users', label: 'Utilisateurs', icon: Users },
    { key: 'tontines', label: 'Tontines', icon: Wallet },
    { key: 'transactions', label: 'Transactions', icon: CreditCard },
    { key: 'premium', label: 'Premium', icon: Crown },
    { key: 'settings', label: 'Paramètres', icon: Settings },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <LinearGradient
        colors={[theme.primary[700], theme.primary[900]]}
        style={styles.sidebar}
      >
        <View style={styles.sidebarHeader}>
          <View style={styles.adminBadge}>
            <ShieldCheck size={20} color="#ffffff" />
          </View>
          <View>
            <ThemedText variant="label" color="#ffffff">Administration</ThemedText>
            <ThemedText variant="small" color={theme.primary[200]}>
              {profile?.full_name || 'Admin'}
            </ThemedText>
          </View>
        </View>

        <ScrollView style={styles.sidebarNav} showsVerticalScrollIndicator={false}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.navItem, active && styles.navItemActive]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Icon size={20} color={active ? '#ffffff' : theme.primary[200]} />
                <ThemedText
                  variant="label"
                  color={active ? '#ffffff' : theme.primary[200]}
                  style={{ fontWeight: active ? '600' : '400' }}
                >
                  {tab.label}
                </ThemedText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <TouchableOpacity
          style={styles.navItem}
          onPress={async () => {
            await signOut();
            router.replace('/(auth)/landing');
          }}
        >
          <LogOut size={20} color={theme.primary[200]} />
          <ThemedText variant="label" color={theme.primary[200]}>Déconnexion</ThemedText>
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView
        style={styles.mainContent}
        contentContainerStyle={styles.mainContentInner}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'overview' && <OverviewTab />}
        {activeTab === 'users' && <UsersTab />}
        {activeTab === 'tontines' && <TontinesTab />}
        {activeTab === 'transactions' && <TransactionsTab />}
        {activeTab === 'premium' && <PremiumTab />}
        {activeTab === 'settings' && <SettingsTab />}
      </ScrollView>
    </View>
  );
}

function OverviewTab() {
  const { theme } = useTheme();
  const [stats, setStats] = useState({
    userCount: 0,
    tontineCount: 0,
    totalTransactions: 0,
    totalRevenue: 0,
    premiumCount: 0,
    pendingPayments: 0,
  });
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const { count: userCount } = await supabase.from('profiles').select('*', { count: 'exact', head: true });
      const { count: tontineCount } = await supabase.from('tontines').select('*', { count: 'exact', head: true });
      const { count: txCount } = await supabase.from('transactions').select('*', { count: 'exact', head: true });
      const { count: premiumCount } = await supabase.from('premium_subscriptions').select('*', { count: 'exact', head: true }).eq('status', 'active');
      const { count: pendingCount } = await supabase.from('contributions').select('*', { count: 'exact', head: true }).eq('status', 'pending');

      const { data: txData } = await supabase.from('transactions').select('amount').eq('type', 'premium').eq('status', 'completed');
      const revenue = (txData || []).reduce((sum: number, t: any) => sum + Number(t.amount), 0);

      setStats({
        userCount: userCount || 0,
        tontineCount: tontineCount || 0,
        totalTransactions: txCount || 0,
        totalRevenue: revenue,
        premiumCount: premiumCount || 0,
        pendingPayments: pendingCount || 0,
      });
    } catch (err) {
      console.error('Admin stats error:', err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const statCards = [
    { label: 'Utilisateurs', value: stats.userCount, icon: Users, color: theme.primary[600], bg: theme.primary[100] },
    { label: 'Tontines', value: stats.tontineCount, icon: Wallet, color: theme.secondary[600], bg: theme.secondary[100] },
    { label: 'Transactions', value: stats.totalTransactions, icon: CreditCard, color: theme.info, bg: theme.info + '20' },
    { label: 'Revenus Premium', value: formatFCFA(stats.totalRevenue), icon: TrendingUp, color: theme.primary[700], bg: theme.primary[100] },
    { label: 'Abonnés Premium', value: stats.premiumCount, icon: Crown, color: theme.secondary[500], bg: theme.secondary[100] },
    { label: 'Paiements en attente', value: stats.pendingPayments, icon: AlertCircle, color: theme.warning, bg: theme.warning + '20' },
  ];

  return (
    <View style={styles.tabContent}>
      <ThemedText variant="heading" style={styles.tabTitle}>Tableau de bord</ThemedText>
      <ThemedText variant="body" color={theme.subtext} style={{ marginBottom: 24 }}>
        Vue d'ensemble de l'application FasoTontine
      </ThemedText>

      <View style={styles.statsGrid}>
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <Card key={i} style={styles.statCard}>
              <View style={[styles.statIcon, { backgroundColor: stat.bg }]}>
                <Icon size={22} color={stat.color} />
              </View>
              <ThemedText variant="subheading" style={styles.statValue} numberOfLines={1}>
                {stat.value}
              </ThemedText>
              <ThemedText variant="small" color={theme.subtext}>{stat.label}</ThemedText>
            </Card>
          );
        })}
      </View>
    </View>
  );
}

function UsersTab() {
  const { theme } = useTheme();
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadUsers = useCallback(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) setUsers(data);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filtered = users.filter((u) =>
    u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    u.phone?.includes(search)
  );

  async function toggleBlock(user: any) {
    const newStatus = user.status === 'blocked' ? 'active' : 'blocked';
    await supabase.from('profiles').update({ status: newStatus }).eq('id', user.id);
    loadUsers();
  }

  return (
    <View style={styles.tabContent}>
      <ThemedText variant="heading" style={styles.tabTitle}>Gestion des utilisateurs</ThemedText>

      <View style={[styles.searchContainer, { backgroundColor: theme.input, borderColor: theme.border }]}>
        <Search size={20} color={theme.muted} />
        <TextInput
          style={[styles.searchInput, { color: theme.text }]}
          placeholder="Rechercher un utilisateur..."
          placeholderTextColor={theme.muted}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <ScrollView
        style={styles.usersList}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadUsers(); }} colors={[theme.primary[600]]} />}
      >
        {filtered.map((user) => (
          <Card key={user.id} style={styles.userCard}>
            <View style={styles.userHeader}>
              <View style={[styles.userAvatar, { backgroundColor: theme.primary[100] }]}>
                <ThemedText variant="label" color={theme.primary[600]}>
                  {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
                </ThemedText>
              </View>
              <View style={styles.userInfo}>
                <ThemedText variant="label">{user.full_name || 'Sans nom'}</ThemedText>
                <ThemedText variant="small" color={theme.subtext}>
                  {user.phone || 'Pas de téléphone'}
                </ThemedText>
              </View>
              <Badge
                label={user.role === 'admin' ? 'Admin' : 'Utilisateur'}
                variant={user.role === 'admin' ? 'primary' : 'neutral'}
                size="sm"
              />
            </View>
            <View style={[styles.userFooter, { borderTopColor: theme.divider }]}>
              <ThemedText variant="small" color={theme.muted}>
                Inscrit le {formatDate(user.created_at)}
              </ThemedText>
              {user.role !== 'admin' && (
                <TouchableOpacity
                  style={[styles.blockButton, { borderColor: user.status === 'blocked' ? theme.primary[600] : theme.error }]}
                  onPress={() => toggleBlock(user)}
                >
                  {user.status === 'blocked' ? (
                    <><UserCheck size={14} color={theme.primary[600]} /><ThemedText variant="small" color={theme.primary[600]}>Débloquer</ThemedText></>
                  ) : (
                    <><Ban size={14} color={theme.error} /><ThemedText variant="small" color={theme.error}>Bloquer</ThemedText></>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

function TontinesTab() {
  const { theme } = useTheme();
  const [tontines, setTontines] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadTontines = useCallback(async () => {
    const { data } = await supabase
      .from('tontines')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setTontines(data);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadTontines();
  }, [loadTontines]);

  const filtered = tontines.filter((t) =>
    t.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <View style={styles.tabContent}>
      <ThemedText variant="heading" style={styles.tabTitle}>Gestion des tontines</ThemedText>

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

      <ScrollView
        style={styles.usersList}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadTontines(); }} colors={[theme.primary[600]]} />}
      >
        {filtered.map((t) => (
          <Card key={t.id} style={styles.userCard}>
            <View style={styles.userHeader}>
              <View style={[styles.userAvatar, { backgroundColor: theme.primary[100] }]}>
                <Wallet size={18} color={theme.primary[600]} />
              </View>
              <View style={styles.userInfo}>
                <ThemedText variant="label">{t.name}</ThemedText>
                <ThemedText variant="small" color={theme.subtext}>
                  {formatFCFA(Number(t.contribution_amount))} - {t.frequency}
                </ThemedText>
              </View>
              <Badge label={statusLabels[t.status] || t.status} variant={t.status === 'active' ? 'success' : 'neutral'} size="sm" />
            </View>
            <View style={[styles.userFooter, { borderTopColor: theme.divider }]}>
              <ThemedText variant="small" color={theme.muted}>
                Créée le {formatDate(t.created_at)}
              </ThemedText>
              <ThemedText variant="small" color={theme.muted}>
                Code: {t.invite_code}
              </ThemedText>
            </View>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

function TransactionsTab() {
  const { theme } = useTheme();
  const [transactions, setTransactions] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadTransactions = useCallback(async () => {
    const { data } = await supabase
      .from('transactions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (data) setTransactions(data);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  return (
    <View style={styles.tabContent}>
      <ThemedText variant="heading" style={styles.tabTitle}>Toutes les transactions</ThemedText>

      <ScrollView
        style={styles.usersList}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadTransactions(); }} colors={[theme.primary[600]]} />}
      >
        {transactions.length === 0 ? (
          <Card style={styles.emptyCard}>
            <CreditCard size={40} color={theme.muted} />
            <ThemedText variant="body" color={theme.subtext}>Aucune transaction</ThemedText>
          </Card>
        ) : (
          transactions.map((tx) => (
            <Card key={tx.id} style={styles.userCard}>
              <View style={styles.userHeader}>
                <View style={[styles.userAvatar, { backgroundColor: tx.type === 'premium' ? theme.secondary[100] : theme.primary[100] }]}>
                  {tx.type === 'premium' ? <Crown size={18} color={theme.secondary[600]} /> : <CreditCard size={18} color={theme.primary[600]} />}
                </View>
                <View style={styles.userInfo}>
                  <ThemedText variant="label">
                    {tx.type === 'premium' ? 'Abonnement Premium' : 'Cotisation'}
                  </ThemedText>
                  <ThemedText variant="small" color={theme.subtext}>
                    {paymentMethodLabels[tx.payment_method] || tx.payment_method} - {timeAgo(tx.created_at)}
                  </ThemedText>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <ThemedText variant="label" color={theme.primary[600]}>
                    {formatFCFA(Number(tx.amount))}
                  </ThemedText>
                  <Badge label={statusLabels[tx.status] || tx.status} variant={tx.status === 'completed' ? 'success' : 'warning'} size="sm" />
                </View>
              </View>
              <View style={[styles.userFooter, { borderTopColor: theme.divider }]}>
                <ThemedText variant="small" color={theme.muted}>
                  Réf: {tx.reference}
                </ThemedText>
                <ThemedText variant="small" color={theme.muted}>
                  Facture: {tx.invoice_number}
                </ThemedText>
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function PremiumTab() {
  const { theme } = useTheme();
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadSubscriptions = useCallback(async () => {
    const { data } = await supabase
      .from('premium_subscriptions')
      .select('*, profiles!premium_subscriptions_user_id_fkey(full_name, phone)')
      .order('created_at', { ascending: false });
    if (data) setSubscriptions(data);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  return (
    <View style={styles.tabContent}>
      <ThemedText variant="heading" style={styles.tabTitle}>Abonnements Premium</ThemedText>

      <ScrollView
        style={styles.usersList}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadSubscriptions(); }} colors={[theme.primary[600]]} />}
      >
        {subscriptions.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Crown size={40} color={theme.muted} />
            <ThemedText variant="body" color={theme.subtext}>Aucun abonnement Premium</ThemedText>
          </Card>
        ) : (
          subscriptions.map((sub) => (
            <Card key={sub.id} style={styles.userCard}>
              <View style={styles.userHeader}>
                <View style={[styles.userAvatar, { backgroundColor: theme.secondary[100] }]}>
                  <Crown size={18} color={theme.secondary[600]} />
                </View>
                <View style={styles.userInfo}>
                  <ThemedText variant="label">
                    {(sub as any).profiles?.full_name || 'Utilisateur'}
                  </ThemedText>
                  <ThemedText variant="small" color={theme.subtext}>
                    Plan: {sub.plan} - {formatFCFA(Number(sub.amount))}
                  </ThemedText>
                </View>
                <Badge label={statusLabels[sub.status] || sub.status} variant={sub.status === 'active' ? 'success' : 'neutral'} size="sm" />
              </View>
              <View style={[styles.userFooter, { borderTopColor: theme.divider }]}>
                <ThemedText variant="small" color={theme.muted}>
                  Début: {formatDate(sub.start_date)}
                </ThemedText>
                <ThemedText variant="small" color={theme.muted}>
                  Fin: {sub.end_date ? formatDate(sub.end_date) : 'À vie'}
                </ThemedText>
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </View>
  );
}

function SettingsTab() {
  const { theme } = useTheme();
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [orangeMoney, setOrangeMoney] = useState('');
  const [moovMoney, setMoovMoney] = useState('');
  const [premiumName, setPremiumName] = useState('');
  const [priceMonthly, setPriceMonthly] = useState('');
  const [priceYearly, setPriceYearly] = useState('');
  const [priceLifetime, setPriceLifetime] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getAdminSettings().then((s) => {
      setSettings(s);
      setOrangeMoney(s.premium_beneficiary_phone || '');
      setMoovMoney('');
      setPremiumName(s.premium_beneficiary_name || '');
      setPriceMonthly(s.premium_price_monthly || '2000');
      setPriceYearly(s.premium_price_yearly || '20000');
      setPriceLifetime(s.premium_price_lifetime || '50000');

      supabase.from('admin_settings').select('key, value').then(({ data }) => {
        if (data) {
          data.forEach((row: any) => {
            if (row.key === 'premium_orange_money') setOrangeMoney(row.value);
            if (row.key === 'premium_moov_money') setMoovMoney(row.value);
          });
        }
      });
    });
  }, []);

  async function handleSave() {
    setSaving(true);
    try {
      await updateAdminSetting('premium_orange_money', orangeMoney);
      await updateAdminSetting('premium_moov_money', moovMoney);
      await updateAdminSetting('premium_beneficiary_name', premiumName);
      await updateAdminSetting('premium_beneficiary_phone', orangeMoney);
      await updateAdminSetting('premium_price_monthly', priceMonthly);
      await updateAdminSetting('premium_price_yearly', priceYearly);
      await updateAdminSetting('premium_price_lifetime', priceLifetime);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error('Settings save error:', err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.tabContent}>
      <ThemedText variant="heading" style={styles.tabTitle}>Paramètres de l'application</ThemedText>

      <Card style={styles.settingsCard}>
        <View style={styles.settingsHeader}>
          <Smartphone size={20} color={theme.primary[600]} />
          <ThemedText variant="subheading">Compte bénéficiaire Premium</ThemedText>
        </View>
        <ThemedText variant="small" color={theme.subtext} style={{ marginBottom: 16 }}>
          Les paiements Premium seront envoyés à ces comptes. Modifiable uniquement par l'administrateur.
        </ThemedText>

        <Input
          label="Orange Money"
          value={orangeMoney}
          onChangeText={setOrangeMoney}
          placeholder="+226 57376272"
          keyboardType="phone-pad"
          leftIcon={<Smartphone size={20} color={theme.muted} />}
        />
        <Input
          label="Moov Money"
          value={moovMoney}
          onChangeText={setMoovMoney}
          placeholder="+226 61114297"
          keyboardType="phone-pad"
          leftIcon={<Smartphone size={20} color={theme.muted} />}
        />
        <Input
          label="Nom du bénéficiaire"
          value={premiumName}
          onChangeText={setPremiumName}
          placeholder="FasoTontine Admin"
          leftIcon={<FileText size={20} color={theme.muted} />}
        />
      </Card>

      <Card style={styles.settingsCard}>
        <View style={styles.settingsHeader}>
          <Crown size={20} color={theme.secondary[600]} />
          <ThemedText variant="subheading">Tarifs Premium</ThemedText>
        </View>
        <Input
          label="Prix mensuel (FCFA)"
          value={priceMonthly}
          onChangeText={setPriceMonthly}
          keyboardType="numeric"
          leftIcon={<TrendingUp size={20} color={theme.muted} />}
        />
        <Input
          label="Prix annuel (FCFA)"
          value={priceYearly}
          onChangeText={setPriceYearly}
          keyboardType="numeric"
          leftIcon={<TrendingUp size={20} color={theme.muted} />}
        />
        <Input
          label="Prix à vie (FCFA)"
          value={priceLifetime}
          onChangeText={setPriceLifetime}
          keyboardType="numeric"
          leftIcon={<TrendingUp size={20} color={theme.muted} />}
        />
      </Card>

      {saved && (
        <View style={[styles.savedBox, { backgroundColor: theme.primary[100] }]}>
          <Check size={16} color={theme.primary[600]} />
          <ThemedText variant="small" color={theme.primary[600]}>Paramètres enregistrés</ThemedText>
        </View>
      )}

      <Button title="Enregistrer les paramètres" onPress={handleSave} loading={saving} icon={<Check size={20} color="#ffffff" />} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row' },
  sidebar: {
    width: 240,
    paddingTop: 40,
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 32,
    paddingHorizontal: 4,
  },
  adminBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sidebarNav: { flex: 1 },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 4,
  },
  navItemActive: {
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  mainContent: { flex: 1 },
  mainContentInner: { padding: 24, paddingTop: 40 },
  tabContent: { gap: 4 },
  tabTitle: { marginBottom: 4 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: { width: '31%', flexGrow: 1, padding: 16, gap: 8 },
  statIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  statValue: { fontSize: 18, marginBottom: 0 },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    minHeight: 50,
    marginBottom: 16,
  },
  searchInput: { flex: 1, fontSize: 16, marginLeft: 10, paddingVertical: 12 },
  usersList: { flex: 1 },
  userCard: { marginBottom: 10, gap: 0 },
  userHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  userAvatar: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  userInfo: { flex: 1 },
  userFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 8,
  },
  blockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1.5,
  },
  emptyCard: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: 12 },
  settingsCard: { gap: 4, marginBottom: 16 },
  settingsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  savedBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 10, marginBottom: 16 },
});
