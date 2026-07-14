import { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useTheme } from '@/context/ThemeContext';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { supabase } from '@/lib/supabase';
import { timeAgo } from '@/lib/theme';
import { Bell, CreditCard, Users, MessageSquare, PiggyBank, AlertCircle, Check, CheckCheck } from 'lucide-react-native';

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  created_at: string;
  tontine_id: string | null;
};

export default function NotificationsScreen() {
  const { theme } = useTheme();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) return;

      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false });

      setNotifications((data || []) as NotificationItem[]);
    } catch (err) {
      console.error('Notifications load error:', err);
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

  async function markAsRead(id: string) {
    await supabase.from('notifications').update({ read: true }).eq('id', id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  async function markAllAsRead() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;
    await supabase.from('notifications').update({ read: true }).eq('user_id', session.user.id).eq('read', false);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  const getIcon = (type: string) => {
    switch (type) {
      case 'payment':
        return <CreditCard size={20} color={theme.primary[600]} />;
      case 'payout':
        return <PiggyBank size={20} color={theme.secondary[600]} />;
      case 'member':
        return <Users size={20} color={theme.info} />;
      case 'message':
        return <MessageSquare size={20} color={theme.info} />;
      case 'reminder':
        return <Bell size={20} color={theme.warning} />;
      case 'alert':
        return <AlertCircle size={20} color={theme.error} />;
      default:
        return <Bell size={20} color={theme.primary[600]} />;
    }
  };

  const getIconBg = (type: string) => {
    switch (type) {
      case 'payment': return theme.primary[100];
      case 'payout': return theme.secondary[100];
      case 'member':
      case 'message': return theme.info + '20';
      case 'reminder': return theme.warning + '20';
      case 'alert': return theme.error + '20';
      default: return theme.primary[100];
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[theme.primary[600]]} />}
    >
      <View style={styles.header}>
        <View>
          <ThemedText variant="heading">Notifications</ThemedText>
          <ThemedText variant="body" color={theme.subtext}>
            {unreadCount} non lue{unreadCount > 1 ? 's' : ''}
          </ThemedText>
        </View>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={markAllAsRead} style={styles.markAllButton}>
            <CheckCheck size={18} color={theme.primary[600]} />
            <ThemedText variant="small" color={theme.primary[600]}>Tout marquer</ThemedText>
          </TouchableOpacity>
        )}
      </View>

      {notifications.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Bell size={48} color={theme.muted} />
          <ThemedText variant="body" color={theme.subtext} style={styles.emptyText}>
            Aucune notification
          </ThemedText>
          <ThemedText variant="small" color={theme.muted}>
            Vos notifications apparaîtront ici
          </ThemedText>
        </Card>
      ) : (
        <View style={styles.list}>
          {notifications.map((n) => (
            <TouchableOpacity
              key={n.id}
              onPress={() => !n.read && markAsRead(n.id)}
              activeOpacity={0.7}
            >
              <Card
                style={[
                  styles.notificationCard,
                  !n.read && { borderColor: theme.primary[300], backgroundColor: theme.primary[50] + '08' },
                ]}
              >
                <View style={[styles.iconBox, { backgroundColor: getIconBg(n.type) }]}>
                  {getIcon(n.type)}
                </View>
                <View style={styles.contentArea}>
                  <View style={styles.titleRow}>
                    <ThemedText variant="label" style={{ flex: 1 }} numberOfLines={1}>
                      {n.title}
                    </ThemedText>
                    {!n.read && <View style={[styles.unreadDot, { backgroundColor: theme.primary[600] }]} />}
                  </View>
                  <ThemedText variant="caption" color={theme.subtext} numberOfLines={2}>
                    {n.message}
                  </ThemedText>
                  <ThemedText variant="small" color={theme.muted} style={styles.time}>
                    {timeAgo(n.created_at)}
                  </ThemedText>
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
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
  markAllButton: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  emptyCard: { alignItems: 'center', justifyContent: 'center', paddingVertical: 48, gap: 12 },
  emptyText: { textAlign: 'center' },
  list: { gap: 10 },
  notificationCard: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  iconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  contentArea: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginLeft: 8 },
  time: { marginTop: 4 },
  spacer: { height: 20 },
});
