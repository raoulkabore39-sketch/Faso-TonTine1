import { View, StyleSheet, ScrollView, TouchableOpacity, Switch, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { languages } from '@/lib/theme';
import { supabase } from '@/lib/supabase';
import {
  User, Moon, Sun, Globe, Bell, Shield, ShieldCheck, LogOut, ChevronRight, Crown,
  Fingerprint, Lock, FileText, HelpCircle, CreditCard, BarChart3, KeyRound, Eye, EyeOff,
} from 'lucide-react-native';
import { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';

export default function SettingsScreen() {
  const router = useRouter();
  const { theme, mode, toggleTheme } = useTheme();
  const { profile, signOut, refreshProfile, isAdmin } = useAuth();
  const isPremium = profile?.is_premium && (!profile.premium_until || new Date(profile.premium_until) > new Date());
  const [notifEnabled, setNotifEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [pinEnabled, setPinEnabled] = useState(!!profile?.pin_code);
  const [autoLogout, setAutoLogout] = useState(false);
  const [biometric, setBiometric] = useState(false);
  const [showLangs, setShowLangs] = useState(false);
  const [selectedLang, setSelectedLang] = useState(profile?.preferred_language || 'fr');

  async function updateProfile(updates: Record<string, any>) {
    if (!profile) return;
    await supabase.from('profiles').update(updates).eq('id', profile.id);
    await refreshProfile();
  }

  async function handleSignOut() {
    await signOut();
    router.replace('/(auth)/splash');
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <ThemedText variant="heading">Paramètres</ThemedText>
      </View>

      <TouchableOpacity onPress={() => router.push('/profile')}>
        <Card style={styles.profileCard}>
          <View style={[styles.avatar, { backgroundColor: theme.primary[100] }]}>
            {profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
            ) : (
              <User size={28} color={theme.primary[600]} />
            )}
          </View>
          <View style={styles.profileInfo}>
            <ThemedText variant="label">{profile?.full_name || 'Utilisateur'}</ThemedText>
            <ThemedText variant="small" color={theme.subtext}>
              {profile?.phone || 'Numéro non défini'}
            </ThemedText>
            <Badge label={isPremium ? 'Premium' : 'Compte gratuit'} variant={isPremium ? 'secondary' : 'neutral'} size="sm" />
          </View>
          <ChevronRight size={20} color={theme.muted} />
        </Card>
      </TouchableOpacity>

      {isAdmin && (
        <TouchableOpacity onPress={() => router.push('/(admin)')} style={styles.premiumCardWrapper}>
          <LinearGradient colors={[theme.primary[700], theme.primary[900]]} style={styles.premiumCard}>
            <View style={styles.premiumLeft}>
              <View style={styles.premiumIcon}>
                <ShieldCheck size={22} color="#ffffff" />
              </View>
              <View>
                <ThemedText variant="label" color="#ffffff">Panneau d'administration</ThemedText>
                <ThemedText variant="small" color={theme.primary[100]}>
                  Gérer l'application
                </ThemedText>
              </View>
            </View>
            <ChevronRight size={20} color="#ffffff" />
          </LinearGradient>
        </TouchableOpacity>
      )}

      <TouchableOpacity onPress={() => router.push('/premium')} style={styles.premiumCardWrapper}>
        <LinearGradient colors={[theme.primary[600], theme.primary[800]]} style={styles.premiumCard}>
          <View style={styles.premiumLeft}>
            <View style={styles.premiumIcon}>
              <Crown size={22} color="#ffffff" />
            </View>
            <View>
              <ThemedText variant="label" color="#ffffff">FasoTontine Premium</ThemedText>
              <ThemedText variant="small" color={theme.primary[100]}>
                Tontines illimitées et plus
              </ThemedText>
            </View>
          </View>
          <ChevronRight size={20} color="#ffffff" />
        </LinearGradient>
      </TouchableOpacity>

      <View style={styles.section}>
        <ThemedText variant="small" color={theme.muted} style={styles.sectionTitle}>
          APPARENCE
        </ThemedText>
        <Card noPadding>
          <SettingsRow icon={mode === 'dark' ? <Moon size={20} color={theme.primary[600]} /> : <Sun size={20} color={theme.primary[600]} />} label="Mode sombre">
            <Switch
              value={mode === 'dark'}
              onValueChange={toggleTheme}
              trackColor={{ false: theme.border, true: theme.primary[600] }}
              thumbColor="#ffffff"
            />
          </SettingsRow>
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText variant="small" color={theme.muted} style={styles.sectionTitle}>
          LANGUE & DEVISE
        </ThemedText>
        <Card noPadding>
          <TouchableOpacity onPress={() => setShowLangs(!showLangs)}>
            <SettingsRow icon={<Globe size={20} color={theme.primary[600]} />} label="Langue" value={languages.find((l) => l.code === selectedLang)?.label || 'Français'} chevron />
          </TouchableOpacity>
          {showLangs && (
            <View style={[styles.langList, { borderTopColor: theme.divider }]}>
              {languages.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={styles.langItem}
                  onPress={async () => {
                    setSelectedLang(lang.code);
                    setShowLangs(false);
                    await updateProfile({ preferred_language: lang.code });
                  }}
                >
                  <ThemedText variant="small">{lang.flag} {lang.label}</ThemedText>
                  {selectedLang === lang.code && <Check />}
                </TouchableOpacity>
              ))}
            </View>
          )}
          <View style={[styles.rowDivider, { borderBottomColor: theme.divider }]} />
          <SettingsRow icon={<CreditCard size={20} color={theme.primary[600]} />} label="Devise" value="FCFA (XOF)" />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText variant="small" color={theme.muted} style={styles.sectionTitle}>
          NOTIFICATIONS
        </ThemedText>
        <Card noPadding>
          <SettingsRow icon={<Bell size={20} color={theme.primary[600]} />} label="Notifications">
            <Switch value={notifEnabled} onValueChange={setNotifEnabled} trackColor={{ false: theme.border, true: theme.primary[600] }} thumbColor="#ffffff" />
          </SettingsRow>
          <View style={[styles.rowDivider, { borderBottomColor: theme.divider }]} />
          <SettingsRow icon={<Bell size={20} color={theme.primary[600]} />} label="Notifications Push">
            <Switch value={pushEnabled} onValueChange={setPushEnabled} trackColor={{ false: theme.border, true: theme.primary[600] }} thumbColor="#ffffff" />
          </SettingsRow>
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText variant="small" color={theme.muted} style={styles.sectionTitle}>
          SÉCURITÉ
        </ThemedText>
        <Card noPadding>
          <SettingsRow icon={<Lock size={20} color={theme.primary[600]} />} label="Code PIN">
            <Switch
              value={pinEnabled}
              onValueChange={async (v) => {
                setPinEnabled(v);
                if (!v) await updateProfile({ pin_code: '' });
              }}
              trackColor={{ false: theme.border, true: theme.primary[600] }}
              thumbColor="#ffffff"
            />
          </SettingsRow>
          <View style={[styles.rowDivider, { borderBottomColor: theme.divider }]} />
          <SettingsRow icon={<Fingerprint size={20} color={theme.primary[600]} />} label="Empreinte digitale">
            <Switch value={biometric} onValueChange={setBiometric} trackColor={{ false: theme.border, true: theme.primary[600] }} thumbColor="#ffffff" />
          </SettingsRow>
          <View style={[styles.rowDivider, { borderBottomColor: theme.divider }]} />
          <SettingsRow icon={<Eye size={20} color={theme.primary[600]} />} label="Reconnaissance faciale">
            <Switch value={biometric} onValueChange={setBiometric} trackColor={{ false: theme.border, true: theme.primary[600] }} thumbColor="#ffffff" />
          </SettingsRow>
          <View style={[styles.rowDivider, { borderBottomColor: theme.divider }]} />
          <SettingsRow icon={<KeyRound size={20} color={theme.primary[600]} />} label="Déconnexion auto.">
            <Switch value={autoLogout} onValueChange={setAutoLogout} trackColor={{ false: theme.border, true: theme.primary[600] }} thumbColor="#ffffff" />
          </SettingsRow>
          <View style={[styles.rowDivider, { borderBottomColor: theme.divider }]} />
          <TouchableOpacity onPress={() => router.push('/profile')}>
            <SettingsRow icon={<Shield size={20} color={theme.primary[600]} />} label="Journal des connexions" chevron />
          </TouchableOpacity>
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText variant="small" color={theme.muted} style={styles.sectionTitle}>
          COMPTABILITÉ
        </ThemedText>
        <Card noPadding>
          <TouchableOpacity onPress={() => router.push('/reports')}>
            <SettingsRow icon={<BarChart3 size={20} color={theme.primary[600]} />} label="Rapports financiers" chevron />
          </TouchableOpacity>
          <View style={[styles.rowDivider, { borderBottomColor: theme.divider }]} />
          <SettingsRow icon={<FileText size={20} color={theme.primary[600]} />} label="Export PDF / Excel" chevron />
        </Card>
      </View>

      <View style={styles.section}>
        <ThemedText variant="small" color={theme.muted} style={styles.sectionTitle}>
          AUTRES
        </ThemedText>
        <Card noPadding>
          <SettingsRow icon={<HelpCircle size={20} color={theme.primary[600]} />} label="Aide & support" chevron />
          onPress={() => router.push('/help')} />
          <View style={[styles.rowDivider, { borderBottomColor: theme.divider }]} />
          <SettingsRow icon={<FileText size={20} color={theme.primary[600]} />} label="Conditions d'utilisation" chevron />
          onPress={() => router.push('/privacy')} />
        </Card>
      </View>
    
<View style={styles.rowDivider} /> 
      <TouchableOpacity onPress={handleSignOut}>
        <Card style={[styles.signOutCard, { borderColor: theme.error + '30' }]}>
          <LogOut size={20} color={theme.error} />
          <ThemedText variant="label" color={theme.error}>Se déconnecter</ThemedText>
        </Card>
      </TouchableOpacity>

      <ThemedText variant="small" color={theme.muted} style={styles.version}>
        FasoTontine v1.0.0 - Burkina Faso
      </ThemedText>

      <View style={styles.spacer} />
    </ScrollView>
  );
}

function SettingsRow({
  icon, label, value, chevron, children,
}: {
  icon: React.ReactNode; label: string; value?: string; chevron?: boolean; children?: React.ReactNode;
}) {
  const { theme } = useTheme();
  return (
    <View style={styles.settingsRow}>
      <View style={[styles.rowIcon, { backgroundColor: theme.primary[50] }]}>{icon}</View>
      <ThemedText variant="label" style={{ flex: 1 }}>{label}</ThemedText>
      {value && <ThemedText variant="small" color={theme.subtext}>{value}</ThemedText>}
      {chevron && <ChevronRight size={18} color={theme.muted} />}
      {children}
    </View>
  );
}

function Check() {
  const { theme } = useTheme();
  return <View style={[styles.checkDot, { backgroundColor: theme.primary[600] }]} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 20 },
  header: { marginBottom: 24 },
  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12 },
  avatar: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  avatarImage: { width: 56, height: 56, borderRadius: 28 },
  profileInfo: { flex: 1, gap: 4 },
  premiumCardWrapper: { marginBottom: 24, borderRadius: 16, overflow: 'hidden' },
  premiumCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16,
  },
  premiumLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  premiumIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  section: { marginBottom: 24 },
  sectionTitle: { marginBottom: 8, fontWeight: '600', letterSpacing: 0.5 },
  settingsRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12, minHeight: 52 },
  rowIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  rowDivider: { borderBottomWidth: 1, marginHorizontal: 16 },
  langList: { borderTopWidth: 1, padding: 8 },
  langItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 8 },
  checkDot: { width: 18, height: 18, borderRadius: 9 },
  signOutCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 16, borderWidth: 1.5 },
  version: { textAlign: 'center', marginTop: 24, fontWeight: '500' },
  spacer: { height: 20 },
});
