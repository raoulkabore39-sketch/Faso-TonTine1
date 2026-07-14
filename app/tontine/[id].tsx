import { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, ViewStyle } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { supabase } from '@/lib/supabase';
import { formatFCFA, formatDate, categoryLabels, frequencyLabels, distributionLabels, statusLabels, paymentMethodLabels } from '@/lib/theme';
import {
  ChevronLeft, Users, Calendar, Wallet, Settings, LogOut, Bell, Copy, Check,
  CreditCard, PiggyBank, FileText, UserPlus, MessageSquare, Crown, Shield, AlertTriangle, Share2, Pause, Archive,
} from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

type TontineData = {
  id: string;
  name: string;
  description: string;
  logo_url: string;
  category: string;
  max_participants: number;
  contribution_amount: number;
  frequency: string;
  start_date: string;
  end_date: string | null;
  status: string;
  invite_code: string;
  rules: string;
  penalty_amount: number;
  distribution_mode: string;
  created_by: string;
};

type MemberData = {
  id: string;
  user_id: string;
  role: string;
  position_order: number;
  status: string;
  full_name: string;
};

type Tab = 'overview' | 'members' | 'contributions' | 'payouts' | 'chat';

export default function TontineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { theme } = useTheme();
  const { profile } = useAuth();
  const [tontine, setTontine] = useState<TontineData | null>(null);
  const [members, setMembers] = useState<MemberData[]>([]);
  const [contributions, setContributions] = useState<any[]>([]);
  const [payouts, setPayouts] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [currentMember, setCurrentMember] = useState<MemberData | null>(null);
  const [newMessage, setNewMessage] = useState('');

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const { data: tontineData } = await supabase
        .from('tontines')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (!tontineData) return;
      setTontine(tontineData as TontineData);

      const { data: memberData } = await supabase
        .from('tontine_members')
        .select('id, user_id, role, position_order, status')
        .eq('tontine_id', id)
        .order('position_order', { ascending: true });

      const memberUserIds = (memberData || []).map((m: any) => m.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', memberUserIds.length > 0 ? memberUserIds : ['00000000-0000-0000-0000-000000000000']);

      const profileMap = new Map((profiles || []).map((p: any) => [p.id, p.full_name]));
      const membersWithNames = (memberData || []).map((m: any) => ({
        ...m,
        full_name: profileMap.get(m.user_id) || 'Utilisateur',
      }));
      setMembers(membersWithNames);

      if (profile) {
        const me = membersWithNames.find((m) => m.user_id === profile.id);
        setCurrentMember(me || null);
      }

      const { data: contribData } = await supabase
        .from('contributions')
        .select('*')
        .eq('tontine_id', id)
        .order('due_date', { ascending: false });

      setContributions(contribData || []);

      const { data: payoutData } = await supabase
        .from('payouts')
        .select('*')
        .eq('tontine_id', id)
        .order('cycle_number', { ascending: true });

      setPayouts(payoutData || []);

      const { data: messageData } = await supabase
        .from('messages')
        .select('*')
        .eq('tontine_id', id)
        .order('created_at', { ascending: true })
        .limit(50);

      setMessages(messageData || []);
    } catch (err) {
      console.error('Tontine detail error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id, profile]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  function copyCode() {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function leaveTontine() {
    if (!profile || !id) return;
    await supabase.from('tontine_members').delete().eq('tontine_id', id).eq('user_id', profile.id);
    router.replace('/(tabs)/tontines');
  }

  async function sendMessage() {
    if (!newMessage.trim() || !profile || !id) return;
    const msg = newMessage.trim();
    setNewMessage('');
    await supabase.from('messages').insert({
      tontine_id: id,
      sender_id: profile.id,
      content: msg,
      type: 'text',
    });
    loadData();
  }

  if (loading && !tontine) {
    return <View style={[styles.container, { backgroundColor: theme.background }]} />;
  }

  if (!tontine) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ThemedText variant="body" color={theme.subtext}>Tontine introuvable</ThemedText>
        <Button title="Retour" onPress={() => router.back()} variant="outline" style={{ marginTop: 16, width: 200 }} />
      </View>
    );
  }

  const isAdmin = currentMember?.role === 'admin' || tontine.created_by === profile?.id;
  const totalCollected = contributions.filter((c) => c.status === 'paid').reduce((sum, c) => sum + Number(c.amount), 0);
  const totalExpected = tontine.contribution_amount * members.length;
  const progressPct = totalExpected > 0 ? Math.min(100, (totalCollected / totalExpected) * 100) : 0;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Aperçu' },
    { key: 'members', label: 'Membres' },
    { key: 'contributions', label: 'Cotisations' },
    { key: 'payouts', label: 'Cagnottes' },
    { key: 'chat', label: 'Chat' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <LinearGradient
        colors={[theme.primary[600], theme.primary[800]]}
        style={styles.headerGradient}
      >
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ChevronLeft size={24} color="#ffffff" />
          </TouchableOpacity>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={copyCode} style={styles.headerAction}>
              {copied ? <Check size={20} color="#ffffff" /> : <Share2 size={20} color="#ffffff" />}
            </TouchableOpacity>
            {isAdmin && (
              <TouchableOpacity style={styles.headerAction}>
                <Settings size={20} color="#ffffff" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.headerContent}>
          <View style={styles.tontineIconLarge}>
            <Users size={28} color={theme.primary[600]} />
          </View>
          <ThemedText variant="heading" color="#ffffff" style={styles.tontineName}>
            {tontine.name}
          </ThemedText>
          <View style={styles.headerBadges}>
            <Badge label={categoryLabels[tontine.category] || tontine.category} variant="primary" size="sm" />
            <Badge label={statusLabels[tontine.status] || tontine.status} variant={tontine.status === 'active' ? 'success' : 'warning'} size="sm" />
          </View>
        </View>

        <View style={styles.codeContainer}>
          <View>
            <ThemedText variant="small" color={theme.primary[200]}>Code d'invitation</ThemedText>
            <ThemedText variant="label" color="#ffffff" style={styles.codeText}>
              {tontine.invite_code}
            </ThemedText>
          </View>
          <TouchableOpacity onPress={copyCode} style={styles.copyButton}>
            {copied ? <Check size={16} color="#ffffff" /> : <Copy size={16} color="#ffffff" />}
            <ThemedText variant="small" color="#ffffff">
              {copied ? 'Copié!' : 'Copier'}
            </ThemedText>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary[600]]} />}
      >
        <View style={styles.tabsRow}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tab,
                activeTab === tab.key && { borderBottomColor: theme.primary[600], borderBottomWidth: 2 },
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <ThemedText
                variant="small"
                color={activeTab === tab.key ? theme.primary[600] : theme.subtext}
                style={{ fontWeight: activeTab === tab.key ? '600' : '400' }}
              >
                {tab.label}
              </ThemedText>
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === 'overview' && (
          <View style={styles.tabContent}>
            <LinearGradient
              colors={[theme.primary[600], theme.primary[800]]}
              style={styles.progressCard}
            >
              <View style={styles.progressHeader}>
                <ThemedText variant="label" color={theme.primary[100]}>Progression des cotisations</ThemedText>
                <ThemedText variant="heading" color="#ffffff">{progressPct.toFixed(0)}%</ThemedText>
              </View>
              <View style={styles.progressBarBg}>
                <View style={[styles.progressBarFill, { width: `${progressPct}%` }]} />
              </View>
              <View style={styles.progressFooter}>
                <View>
                  <ThemedText variant="small" color={theme.primary[200]}>Collecté</ThemedText>
                  <ThemedText variant="label" color="#ffffff">{formatFCFA(totalCollected)}</ThemedText>
                </View>
                <View>
                  <ThemedText variant="small" color={theme.primary[200]}>Objectif</ThemedText>
                  <ThemedText variant="label" color="#ffffff">{formatFCFA(totalExpected)}</ThemedText>
                </View>
              </View>
            </LinearGradient>

            <Card style={styles.infoCard}>
              <InfoRow icon={<Wallet size={18} color={theme.primary[600]} />} label="Cotisation" value={formatFCFA(tontine.contribution_amount)} />
              <View style={[styles.divider, { borderBottomColor: theme.divider }]} />
              <InfoRow icon={<Calendar size={18} color={theme.primary[600]} />} label="Fréquence" value={frequencyLabels[tontine.frequency] || tontine.frequency} />
              <View style={[styles.divider, { borderBottomColor: theme.divider }]} />
              <InfoRow icon={<Users size={18} color={theme.primary[600]} />} label="Membres" value={`${members.length} / ${tontine.max_participants}`} />
              <View style={[styles.divider, { borderBottomColor: theme.divider }]} />
              <InfoRow icon={<Calendar size={18} color={theme.primary[600]} />} label="Début" value={formatDate(tontine.start_date)} />
              <View style={[styles.divider, { borderBottomColor: theme.divider }]} />
              <InfoRow icon={<Calendar size={18} color={theme.primary[600]} />} label="Fin" value={formatDate(tontine.end_date)} />
              <View style={[styles.divider, { borderBottomColor: theme.divider }]} />
              <InfoRow icon={<PiggyBank size={18} color={theme.primary[600]} />} label="Distribution" value={distributionLabels[tontine.distribution_mode] || tontine.distribution_mode} />
              {tontine.penalty_amount > 0 && (
                <>
                  <View style={[styles.divider, { borderBottomColor: theme.divider }]} />
                  <InfoRow icon={<AlertTriangle size={18} color={theme.error} />} label="Pénalité retard" value={formatFCFA(tontine.penalty_amount)} />
                </>
              )}
            </Card>

            {tontine.description ? (
              <Card style={styles.infoCard}>
                <ThemedText variant="label" style={{ marginBottom: 8 }}>Description</ThemedText>
                <ThemedText variant="body" color={theme.subtext}>{tontine.description}</ThemedText>
              </Card>
            ) : null}

            {tontine.rules ? (
              <Card style={styles.infoCard}>
                <View style={styles.cardHeader}>
                  <FileText size={18} color={theme.primary[600]} />
                  <ThemedText variant="label">Règlement intérieur</ThemedText>
                </View>
                <ThemedText variant="body" color={theme.subtext}>{tontine.rules}</ThemedText>
              </Card>
            ) : null}

            <View style={styles.actionsRow}>
              <Button title="Cotiser maintenant" onPress={() => router.push(`/payment/${id}`)} icon={<CreditCard size={18} color="#ffffff" />} />
              {!isAdmin && (
                <Button title="Quitter la tontine" onPress={leaveTontine} variant="danger" icon={<LogOut size={18} color="#ffffff" />} />
              )}
              {isAdmin && (
                <>
                  <Button title="Suspendre" onPress={() => {}} variant="outline" icon={<Pause size={18} color={theme.primary[600]} />} />
                  <Button title="Archiver" onPress={() => {}} variant="outline" icon={<Archive size={18} color={theme.primary[600]} />} />
                </>
              )}
            </View>
          </View>
        )}

        {activeTab === 'members' && (
          <View style={styles.tabContent}>
            <View style={styles.sectionHeader}>
              <ThemedText variant="subheading">{members.length} membres</ThemedText>
              {isAdmin && (
                <TouchableOpacity style={styles.addMemberBtn}>
                  <UserPlus size={18} color={theme.primary[600]} />
                  <ThemedText variant="small" color={theme.primary[600]}>Inviter</ThemedText>
                </TouchableOpacity>
              )}
            </View>
            <Card noPadding>
              {members.map((m, i) => (
                <View
                  key={m.id}
                  style={[
                    styles.memberItem,
                    i < members.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.divider },
                  ]}
                >
                  <View style={[styles.memberAvatar, { backgroundColor: theme.primary[100] }]}>
                    <ThemedText variant="label" color={theme.primary[600]}>
                      {m.full_name.charAt(0).toUpperCase()}
                    </ThemedText>
                  </View>
                  <View style={styles.memberInfo}>
                    <ThemedText variant="label">{m.full_name}</ThemedText>
                    <ThemedText variant="small" color={theme.subtext}>
                      Position #{m.position_order || i + 1}
                    </ThemedText>
                  </View>
                  {m.role === 'admin' && (
                    <Badge label="Admin" variant="primary" size="sm" />
                  )}
                  {m.status !== 'active' && (
                    <Badge label={statusLabels[m.status] || m.status} variant="neutral" size="sm" />
                  )}
                </View>
              ))}
            </Card>
          </View>
        )}

        {activeTab === 'contributions' && (
          <View style={styles.tabContent}>
            <ThemedText variant="subheading" style={{ marginBottom: 16 }}>Cotisations</ThemedText>
            {contributions.length === 0 ? (
              <Card style={styles.emptyCard}>
                <CreditCard size={40} color={theme.muted} />
                <ThemedText variant="body" color={theme.subtext}>Aucune cotisation</ThemedText>
              </Card>
            ) : (
              <Card noPadding>
                {contributions.map((c, i) => {
                  const member = members.find((m) => m.id === c.member_id);
                  return (
                    <View
                      key={c.id}
                      style={[
                        styles.contribItem,
                        i < contributions.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.divider },
                      ]}
                    >
                      <View style={[styles.contribIcon, { backgroundColor: c.status === 'paid' ? theme.primary[100] : theme.secondary[100] }]}>
                        <CreditCard size={18} color={c.status === 'paid' ? theme.primary[600] : theme.secondary[600]} />
                      </View>
                      <View style={styles.contribInfo}>
                        <ThemedText variant="label">{member?.full_name || 'Membre'}</ThemedText>
                        <ThemedText variant="small" color={theme.subtext}>
                          {paymentMethodLabels[c.payment_method] || c.payment_method} - {formatDate(c.due_date)}
                        </ThemedText>
                      </View>
                      <View style={styles.contribRight}>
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
        )}

        {activeTab === 'payouts' && (
          <View style={styles.tabContent}>
            <ThemedText variant="subheading" style={{ marginBottom: 16 }}>Cagnottes distribuées</ThemedText>
            {payouts.length === 0 ? (
              <Card style={styles.emptyCard}>
                <PiggyBank size={40} color={theme.muted} />
                <ThemedText variant="body" color={theme.subtext}>Aucune distribution pour le moment</ThemedText>
              </Card>
            ) : (
              <Card noPadding>
                {payouts.map((p, i) => {
                  const recipient = members.find((m) => m.user_id === p.recipient_id);
                  return (
                    <View
                      key={p.id}
                      style={[
                        styles.contribItem,
                        i < payouts.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.divider },
                      ]}
                    >
                      <View style={[styles.contribIcon, { backgroundColor: theme.secondary[100] }]}>
                        <PiggyBank size={18} color={theme.secondary[600]} />
                      </View>
                      <View style={styles.contribInfo}>
                        <ThemedText variant="label">{recipient?.full_name || 'Bénéficiaire'}</ThemedText>
                        <ThemedText variant="small" color={theme.subtext}>
                          Cycle #{p.cycle_number}
                        </ThemedText>
                      </View>
                      <View style={styles.contribRight}>
                        <ThemedText variant="label" color={theme.secondary[600]}>
                          {formatFCFA(Number(p.amount))}
                        </ThemedText>
                        <Badge label={statusLabels[p.status] || p.status} variant={p.status === 'validated' ? 'success' : 'warning'} size="sm" />
                      </View>
                    </View>
                  );
                })}
              </Card>
            )}
          </View>
        )}

        {activeTab === 'chat' && (
          <View style={styles.chatContainer}>
            <ScrollView style={styles.chatMessages} contentContainerStyle={{ paddingVertical: 12, gap: 8 }}>
              {messages.length === 0 ? (
                <View style={styles.chatEmpty}>
                  <MessageSquare size={32} color={theme.muted} />
                  <ThemedText variant="body" color={theme.subtext}>Aucun message. Démarrez la conversation!</ThemedText>
                </View>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.sender_id === profile?.id;
                  const sender = members.find((m) => m.user_id === msg.sender_id);
                  return (
                    <View key={msg.id} style={[styles.messageBubble, isMine ? styles.messageMine : styles.messageOther]}>
                      {!isMine && (
                        <ThemedText variant="small" color={theme.primary[600]} style={{ marginBottom: 2, fontWeight: '600' }}>
                          {sender?.full_name || 'Membre'}
                        </ThemedText>
                      )}
                      <ThemedText variant="body" color={isMine ? '#ffffff' : theme.text}>
                        {msg.content}
                      </ThemedText>
                    </View>
                  );
                })
              )}
            </ScrollView>
            <View style={[styles.chatInputRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
              <TextInput
                style={[styles.chatInput, { color: theme.text }]}
                placeholder="Écrivez un message..."
                placeholderTextColor={theme.muted}
                value={newMessage}
                onChangeText={setNewMessage}
              />
              <TouchableOpacity onPress={sendMessage} style={[styles.sendButton, { backgroundColor: theme.primary[600] }]}>
                <MessageSquare size={18} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.spacer} />
      </ScrollView>
    </View>
  );
}

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.infoRow}>
      <View style={[styles.infoIcon, { backgroundColor: theme.primary[50] }]}>{icon}</View>
      <ThemedText variant="body" style={{ flex: 1 }}>{label}</ThemedText>
      <ThemedText variant="label" color={theme.primary[600]}>{value}</ThemedText>
    </View>
  );
}

import { TextInput } from 'react-native';

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerGradient: { paddingTop: 50, paddingHorizontal: 20, paddingBottom: 20 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  backButton: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  headerActions: { flexDirection: 'row', gap: 8 },
  headerAction: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  headerContent: { alignItems: 'center', marginBottom: 20 },
  tontineIconLarge: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#ffffff', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  tontineName: { fontSize: 24, marginBottom: 12, textAlign: 'center' },
  headerBadges: { flexDirection: 'row', gap: 8 },
  codeContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, padding: 12 },
  codeText: { fontSize: 18, fontWeight: '700', letterSpacing: 2, marginTop: 2 },
  copyButton: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 8 },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 20 },
  tabsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 8, marginBottom: 16 },
  tab: { paddingVertical: 8, paddingHorizontal: 4 },
  tabContent: { gap: 12 },
  progressCard: { borderRadius: 16, padding: 20 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  progressBarBg: { height: 8, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 4, marginBottom: 12 },
  progressBarFill: { height: 8, backgroundColor: '#ffffff', borderRadius: 4 },
  progressFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  infoCard: { gap: 0 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  infoIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  divider: { borderBottomWidth: 1, marginHorizontal: 4 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  actionsRow: { gap: 12, marginTop: 8 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  addMemberBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  memberItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  memberAvatar: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  memberInfo: { flex: 1 },
  contribItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  contribIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  contribInfo: { flex: 1 },
  contribRight: { alignItems: 'flex-end', gap: 4 },
  emptyCard: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: 12 },
  chatContainer: { flex: 1, minHeight: 400 },
  chatMessages: { flex: 1 },
  chatEmpty: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40, gap: 12 },
  messageBubble: { maxWidth: '80%', padding: 12, borderRadius: 16, marginHorizontal: 4 },
  messageMine: { alignSelf: 'flex-end', backgroundColor: '#059669' },
  messageOther: { alignSelf: 'flex-start', backgroundColor: '#f1f5f9' },
  chatInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 12, marginTop: 8 },
  chatInput: { flex: 1, paddingVertical: 12, fontSize: 16 },
  sendButton: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  spacer: { height: 20 },
});
