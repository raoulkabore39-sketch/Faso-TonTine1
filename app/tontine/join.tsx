import { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { supabase } from '@/lib/supabase';
import { formatFCFA, categoryLabels, frequencyLabels } from '@/lib/theme';
import { ChevronLeft, LogIn, Users, Wallet, Calendar, Check, AlertCircle } from 'lucide-react-native';

export default function JoinTontineScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { profile } = useAuth();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [foundTontine, setFoundTontine] = useState<any>(null);
  const [memberCount, setMemberCount] = useState(0);

  async function searchTontine() {
    setError('');
    setFoundTontine(null);
    if (!code.trim()) {
      setError('Veuillez entrer un code d\'invitation');
      return;
    }
    setSearching(true);
    try {
      const { data, error: err } = await supabase
        .from('tontines')
        .select('*')
        .eq('invite_code', code.trim().toUpperCase())
        .maybeSingle();

      if (err) throw err;
      if (!data) {
        setError('Aucune tontine trouvée avec ce code');
        return;
      }

      const { count } = await supabase
        .from('tontine_members')
        .select('*', { count: 'exact', head: true })
        .eq('tontine_id', data.id)
        .eq('status', 'active');

      setMemberCount(count || 0);
      setFoundTontine(data);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la recherche');
    } finally {
      setSearching(false);
    }
  }

  async function handleJoin() {
    if (!foundTontine || !profile) return;
    setLoading(true);
    setError('');
    try {
      const { data: existing } = await supabase
        .from('tontine_members')
        .select('id')
        .eq('tontine_id', foundTontine.id)
        .eq('user_id', profile.id)
        .maybeSingle();

      if (existing) {
        setError('Vous êtes déjà membre de cette tontine');
        setLoading(false);
        return;
      }

      if (memberCount >= foundTontine.max_participants) {
        setError('Cette tontine est complète');
        setLoading(false);
        return;
      }

      const { error: err } = await supabase.from('tontine_members').insert({
        tontine_id: foundTontine.id,
        user_id: profile.id,
        role: 'member',
        position_order: memberCount + 1,
        status: 'active',
      });

      if (err) throw err;

      router.replace(`/tontine/${foundTontine.id}`);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'inscription');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} />
        </TouchableOpacity>
        <ThemedText variant="subheading">Rejoindre une tontine</ThemedText>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.iconContainer}>
            <View style={[styles.iconCircle, { backgroundColor: theme.primary[100] }]}>
              <LogIn size={36} color={theme.primary[600]} />
            </View>
          </View>

          <ThemedText variant="body" color={theme.subtext} style={styles.subtitle}>
            Entrez le code d'invitation fourni par l'administrateur de la tontine
          </ThemedText>

          <Input
            label="Code d'invitation"
            placeholder="Ex: AB12CD34"
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            leftIcon={<LogIn size={20} color={theme.muted} />}
          />

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: theme.error + '15' }]}>
              <AlertCircle size={16} color={theme.error} />
              <ThemedText variant="caption" color={theme.error} style={{ flex: 1, marginLeft: 8 }}>
                {error}
              </ThemedText>
            </View>
          ) : null}

          {!foundTontine && (
            <Button title="Rechercher" onPress={searchTontine} loading={searching} />
          )}

          {foundTontine && (
            <View style={styles.foundContainer}>
              <Card style={styles.foundCard}>
                <View style={styles.foundHeader}>
                  <View style={[styles.foundIcon, { backgroundColor: theme.primary[100] }]}>
                    <Users size={24} color={theme.primary[600]} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <ThemedText variant="label">{foundTontine.name}</ThemedText>
                    <ThemedText variant="small" color={theme.subtext}>
                      {categoryLabels[foundTontine.category] || foundTontine.category}
                    </ThemedText>
                  </View>
                  <View style={styles.foundBadge}>
                    <Check size={14} color={theme.primary[600]} />
                  </View>
                </View>

                {foundTontine.description ? (
                  <ThemedText variant="caption" color={theme.subtext} style={styles.foundDesc}>
                    {foundTontine.description}
                  </ThemedText>
                ) : null}

                <View style={[styles.foundStats, { borderTopColor: theme.divider }]}>
                  <View style={styles.foundStat}>
                    <Wallet size={16} color={theme.primary[600]} />
                    <ThemedText variant="small" color={theme.subtext}>
                      {formatFCFA(Number(foundTontine.contribution_amount))}
                    </ThemedText>
                  </View>
                  <View style={styles.foundStat}>
                    <Calendar size={16} color={theme.primary[600]} />
                    <ThemedText variant="small" color={theme.subtext}>
                      {frequencyLabels[foundTontine.frequency] || foundTontine.frequency}
                    </ThemedText>
                  </View>
                  <View style={styles.foundStat}>
                    <Users size={16} color={theme.primary[600]} />
                    <ThemedText variant="small" color={theme.subtext}>
                      {memberCount}/{foundTontine.max_participants}
                    </ThemedText>
                  </View>
                </View>
              </Card>

              <View style={styles.foundActions}>
                <Button title="Rejoindre la tontine" onPress={handleJoin} loading={loading} icon={<Check size={20} color="#ffffff" />} />
                <Button
                  title="Annuler"
                  onPress={() => {
                    setFoundTontine(null);
                    setCode('');
                  }}
                  variant="outline"
                />
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 12 },
  backButton: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 20 },
  iconContainer: { alignItems: 'center', marginBottom: 16 },
  iconCircle: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
  subtitle: { textAlign: 'center', marginBottom: 24, paddingHorizontal: 20 },
  errorBox: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, marginBottom: 16 },
  foundContainer: { gap: 16 },
  foundCard: { gap: 0 },
  foundHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  foundIcon: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  foundBadge: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#ecfdf5', justifyContent: 'center', alignItems: 'center' },
  foundDesc: { marginBottom: 12 },
  foundStats: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 12, borderTopWidth: 1, gap: 8 },
  foundStat: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  foundActions: { gap: 12 },
});
