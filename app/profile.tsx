import { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { supabase } from '@/lib/supabase';
import { formatDate, timeAgo } from '@/lib/theme';
import {
  ChevronLeft, User, Phone, Mail, Camera, Shield, LogOut, KeyRound,
  Fingerprint, Eye, FileText, Clock, Smartphone, Monitor, MapPin, Wallet,
} from 'lucide-react-native';

export default function ProfileScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { profile, session, signOut, refreshProfile } = useAuth();
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [orangeMoney, setOrangeMoney] = useState(profile?.orange_money_number || '');
  const [moovMoney, setMoovMoney] = useState(profile?.moov_money_number || '');
  const [loading, setLoading] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [tontineCount, setTontineCount] = useState(0);
  const [totalContributed, setTotalContributed] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!profile) return;
    try {
      const { count } = await supabase
        .from('tontine_members')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('status', 'active');
      setTontineCount(count || 0);

      const { data: memberRecords } = await supabase
        .from('tontine_members')
        .select('id')
        .eq('user_id', profile.id);

      const memberIds = (memberRecords || []).map((m: any) => m.id);
      const { data: contribData } = await supabase
        .from('contributions')
        .select('amount, status')
        .in('member_id', memberIds.length > 0 ? memberIds : ['00000000-0000-0000-0000-000000000000'])
        .eq('status', 'paid');
      setTotalContributed((contribData || []).reduce((sum: number, c: any) => sum + Number(c.amount), 0));

      const { data: logData } = await supabase
        .from('connection_logs')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(10);
      setLogs(logData || []);
    } catch (err) {
      console.error('Profile load error:', err);
    } finally {
      setRefreshing(false);
    }
  }, [profile]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleSave() {
    setLoading(true);
    try {
      await supabase.from('profiles').update({
        full_name: fullName,
        phone: phone,
        orange_money_number: orangeMoney,
        moov_money_number: moovMoney,
      }).eq('id', profile?.id);
      await refreshProfile();
      setEditing(false);
    } catch (err) {
      console.error('Profile update error:', err);
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    router.replace('/(auth)/splash');
  }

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
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} />
        </TouchableOpacity>
        <ThemedText variant="subheading">Profil</ThemedText>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.profileSection}>
        <View style={[styles.avatar, { backgroundColor: theme.primary[100] }]}>
          {profile?.avatar_url ? (
            <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
          ) : (
            <User size={40} color={theme.primary[600]} />
          )}
        </View>
        <TouchableOpacity style={[styles.cameraBtn, { backgroundColor: theme.secondary[500] }]}>
          <Camera size={16} color="#ffffff" />
        </TouchableOpacity>
      </View>

      <ThemedText variant="heading" style={styles.name}>
        {profile?.full_name || 'Utilisateur'}
      </ThemedText>
      <ThemedText variant="body" color={theme.subtext} style={styles.email}>
        {session?.user?.email || 'Pas d\'email'}
      </ThemedText>

      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <ThemedText variant="heading" color={theme.primary[600]}>{tontineCount}</ThemedText>
          <ThemedText variant="small" color={theme.subtext}>Tontines</ThemedText>
        </Card>
        <Card style={styles.statCard}>
          <ThemedText variant="heading" color={theme.secondary[600]} style={{ fontSize: 18 }}>
            {new Intl.NumberFormat('fr-FR').format(totalContributed)}
          </ThemedText>
          <ThemedText variant="small" color={theme.subtext}>FCFA cotisés</ThemedText>
        </Card>
        <Card style={styles.statCard}>
          <ThemedText variant="heading" color={theme.info}>{logs.length}</ThemedText>
          <ThemedText variant="small" color={theme.subtext}>Connexions</ThemedText>
        </Card>
      </View>

      {editing ? (
        <View style={styles.editSection}>
          <Input label="Nom complet" value={fullName} onChangeText={setFullName} leftIcon={<User size={20} color={theme.muted} />} />
          <Input label="Téléphone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" leftIcon={<Phone size={20} color={theme.muted} />} />
          <ThemedText variant="label" color={theme.subtext}>
            Comptes de paiement
          </ThemedText>
          <Input label="Orange Money" value={orangeMoney} onChangeText={setOrangeMoney} keyboardType="phone-pad" leftIcon={<Smartphone size={20} color={theme.muted} />} />
          <Input label="Moov Money" value={moovMoney} onChangeText={setMoovMoney} keyboardType="phone-pad" leftIcon={<Smartphone size={20} color={theme.muted} />} />
          <View style={styles.editActions}>
            <Button title="Enregistrer" onPress={handleSave} loading={loading} />
            <Button title="Annuler" onPress={() => setEditing(false)} variant="outline" />
          </View>
        </View>
      ) : (
        <View style={styles.infoSection}>
          <Card noPadding>
            <InfoRow icon={<User size={18} color={theme.primary[600]} />} label="Nom" value={profile?.full_name || '—'} />
            <View style={[styles.divider, { borderBottomColor: theme.divider }]} />
            <InfoRow icon={<Phone size={18} color={theme.primary[600]} />} label="Téléphone" value={profile?.phone || '—'} />
            <View style={[styles.divider, { borderBottomColor: theme.divider }]} />
            <InfoRow icon={<Mail size={18} color={theme.primary[600]} />} label="Email" value={session?.user?.email || '—'} />
            <View style={[styles.divider, { borderBottomColor: theme.divider }]} />
            <InfoRow icon={<Smartphone size={18} color={theme.primary[600]} />} label="Orange Money" value={profile?.orange_money_number || 'Non renseigné'} />
            <View style={[styles.divider, { borderBottomColor: theme.divider }]} />
            <InfoRow icon={<Smartphone size={18} color={theme.primary[600]} />} label="Moov Money" value={profile?.moov_money_number || 'Non renseigné'} />
          </Card>

          <Button title="Modifier le profil" onPress={() => setEditing(true)} variant="outline" icon={<User size={18} color={theme.primary[600]} />} />
        </View>
      )}

      <View style={styles.section}>
        <ThemedText variant="small" color={theme.muted} style={styles.sectionTitle}>
          SÉCURITÉ
        </ThemedText>
        <Card noPadding>
          <SecurityRow icon={<KeyRound size={18} color={theme.primary[600]} />} label="Code PIN" value={profile?.pin_code ? 'Activé' : 'Désactivé'} />
          <View style={[styles.divider, { borderBottomColor: theme.divider }]} />
          <SecurityRow icon={<Fingerprint size={18} color={theme.primary[600]} />} label="Empreinte digitale" value="Désactivé" />
          <View style={[styles.divider, { borderBottomColor: theme.divider }]} />
          <SecurityRow icon={<Eye size={18} color={theme.primary[600]} />} label="Reconnaissance faciale" value="Désactivé" />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText variant="small" color={theme.muted} style={styles.sectionTitle}>
          JOURNAL DES CONNEXIONS
        </ThemedText>
        {logs.length === 0 ? (
          <Card style={styles.emptyCard}>
            <Clock size={32} color={theme.muted} />
            <ThemedText variant="body" color={theme.subtext}>Aucune connexion enregistrée</ThemedText>
          </Card>
        ) : (
          <Card noPadding>
            {logs.map((log, i) => (
              <View
                key={log.id}
                style={[
                  styles.logItem,
                  i < logs.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.divider },
                ]}
              >
                <View style={[styles.logIcon, { backgroundColor: theme.primary[100] }]}>
                  <Monitor size={16} color={theme.primary[600]} />
                </View>
                <View style={{ flex: 1 }}>
                  <ThemedText variant="small">{log.device || 'Appareil'}</ThemedText>
                  <ThemedText variant="small" color={theme.muted}>
                    {log.ip_address || 'IP inconnue'}
                  </ThemedText>
                </View>
                <ThemedText variant="small" color={theme.muted}>
                  {timeAgo(log.created_at)}
                </ThemedText>
              </View>
            ))}
          </Card>
        )}
      </View>

      <TouchableOpacity onPress={handleSignOut}>
        <Card style={[styles.signOutCard, { borderColor: theme.error + '30' }]}>
          <LogOut size={20} color={theme.error} />
          <ThemedText variant="label" color={theme.error}>Se déconnecter</ThemedText>
        </Card>
      </TouchableOpacity>

      <View style={styles.spacer} />
    </ScrollView>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.infoRow}>
      <View style={[styles.infoIcon, { backgroundColor: theme.primary[50] }]}>{icon}</View>
      <View style={{ flex: 1 }}>
        <ThemedText variant="small" color={theme.muted}>{label}</ThemedText>
        <ThemedText variant="label">{value}</ThemedText>
      </View>
    </View>
  );
}

function SecurityRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.infoRow}>
      <View style={[styles.infoIcon, { backgroundColor: theme.primary[50] }]}>{icon}</View>
      <ThemedText variant="label" style={{ flex: 1 }}>{label}</ThemedText>
      <Badge label={value} variant={value === 'Activé' ? 'success' : 'neutral'} size="sm" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  backButton: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  profileSection: { alignItems: 'center', marginBottom: 16, position: 'relative' },
  avatar: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center' },
  avatarImage: { width: 100, height: 100, borderRadius: 50 },
  cameraBtn: { position: 'absolute', bottom: 0, right: '35%', width: 32, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', borderWidth: 3, borderColor: '#ffffff' },
  name: { textAlign: 'center', marginBottom: 4 },
  email: { textAlign: 'center', marginBottom: 24 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 24 },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: 16, gap: 4 },
  infoSection: { gap: 16, marginBottom: 24 },
  editSection: { gap: 4, marginBottom: 24 },
  editActions: { gap: 12, marginTop: 8 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  infoIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  divider: { borderBottomWidth: 1, marginHorizontal: 16 },
  section: { marginBottom: 24 },
  sectionTitle: { marginBottom: 8, fontWeight: '600', letterSpacing: 0.5 },
  emptyCard: { alignItems: 'center', justifyContent: 'center', paddingVertical: 32, gap: 12 },
  logItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  logIcon: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  signOutCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16, borderWidth: 1.5 },
  spacer: { height: 20 },
});
