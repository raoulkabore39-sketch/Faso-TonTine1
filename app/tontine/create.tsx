import { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { ThemedText } from '@/components/ThemedText';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { supabase } from '@/lib/supabase';
import { categoryLabels, frequencyLabels, distributionLabels } from '@/lib/theme';
import { ChevronLeft, Users, Calendar, Wallet, FileText, AlertTriangle, PiggyBank, Check } from 'lucide-react-native';

export default function CreateTontineScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const { profile } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('famille');
  const [maxParticipants, setMaxParticipants] = useState('10');
  const [contributionAmount, setContributionAmount] = useState('5000');
  const [frequency, setFrequency] = useState('mensuelle');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [distributionMode, setDistributionMode] = useState('rotation');
  const [rules, setRules] = useState('');
  const [penaltyAmount, setPenaltyAmount] = useState('0');

  const totalSteps = 3;

  async function handleCreate() {
    setError('');
    if (!name.trim()) {
      setError('Veuillez entrer le nom de la tontine');
      return;
    }
    if (!contributionAmount || Number(contributionAmount) <= 0) {
      setError('Le montant de cotisation doit être supérieur à 0');
      return;
    }
    if (!profile) {
      setError('Vous devez être connecté');
      return;
    }

    setLoading(true);
    try {
      const { data, error: err } = await supabase
        .from('tontines')
        .insert({
          name: name.trim(),
          description: description.trim(),
          category,
          max_participants: Number(maxParticipants) || 10,
          contribution_amount: Number(contributionAmount),
          frequency,
          start_date: startDate,
          end_date: endDate || null,
          distribution_mode: distributionMode,
          rules: rules.trim(),
          penalty_amount: Number(penaltyAmount) || 0,
          created_by: profile.id,
        })
        .select()
        .single();

      if (err) throw err;

      if (data) {
        await supabase.from('tontine_members').insert({
          tontine_id: data.id,
          user_id: profile.id,
          role: 'admin',
          position_order: 1,
          status: 'active',
        });
      }

      router.replace(`/tontine/${data.id}`);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la création');
    } finally {
      setLoading(false);
    }
  }

  const categories = Object.entries(categoryLabels).map(([key, label]) => ({ key, label }));
  const frequencies = Object.entries(frequencyLabels).map(([key, label]) => ({ key, label }));
  const distributions = Object.entries(distributionLabels).map(([key, label]) => ({ key, label }));

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => (step > 1 ? setStep(step - 1) : router.back())} style={styles.backButton}>
          <ChevronLeft size={24} color={theme.text} />
        </TouchableOpacity>
        <ThemedText variant="subheading">Créer une tontine</ThemedText>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.progressRow}>
        {Array.from({ length: totalSteps }).map((_, i) => (
          <View
            key={i}
            style={[
              styles.progressDot,
              {
                backgroundColor: i + 1 <= step ? theme.primary[600] : theme.border,
                flex: i + 1 === step ? 2 : 1,
              },
            ]}
          />
        ))}
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          {step === 1 && (
            <View style={styles.step}>
              <ThemedText variant="subheading" style={styles.stepTitle}>
                Informations générales
              </ThemedText>
              <Input label="Nom de la tontine" placeholder="Ex: Tontine famille 2024" value={name} onChangeText={setName} />
              <Input
                label="Description (optionnel)"
                placeholder="Décrivez l'objectif de votre tontine"
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
                style={{ minHeight: 80, textAlignVertical: 'top' }}
              />

              <ThemedText variant="label" color={theme.subtext} style={styles.fieldLabel}>
                Catégorie
              </ThemedText>
              <View style={styles.chipGrid}>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat.key}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: category === cat.key ? theme.primary[600] : theme.card,
                        borderColor: category === cat.key ? theme.primary[600] : theme.border,
                      },
                    ]}
                    onPress={() => setCategory(cat.key)}
                  >
                    <ThemedText variant="small" color={category === cat.key ? '#ffffff' : theme.subtext}>
                      {cat.label}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {step === 2 && (
            <View style={styles.step}>
              <ThemedText variant="subheading" style={styles.stepTitle}>
                Cotisations & fréquence
              </ThemedText>
              <Input
                label="Montant de cotisation (FCFA)"
                placeholder="5000"
                value={contributionAmount}
                onChangeText={setContributionAmount}
                keyboardType="numeric"
                leftIcon={<Wallet size={20} color={theme.muted} />}
              />
              <Input
                label="Nombre maximum de participants"
                placeholder="10"
                value={maxParticipants}
                onChangeText={setMaxParticipants}
                keyboardType="numeric"
                leftIcon={<Users size={20} color={theme.muted} />}
              />

              <ThemedText variant="label" color={theme.subtext} style={styles.fieldLabel}>
                Fréquence de cotisation
              </ThemedText>
              <View style={styles.chipRow}>
                {frequencies.map((freq) => (
                  <TouchableOpacity
                    key={freq.key}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: frequency === freq.key ? theme.primary[600] : theme.card,
                        borderColor: frequency === freq.key ? theme.primary[600] : theme.border,
                      },
                    ]}
                    onPress={() => setFrequency(freq.key)}
                  >
                    <ThemedText variant="small" color={frequency === freq.key ? '#ffffff' : theme.subtext}>
                      {freq.label}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>

              <Input
                label="Date de début"
                placeholder="AAAA-MM-JJ"
                value={startDate}
                onChangeText={setStartDate}
                leftIcon={<Calendar size={20} color={theme.muted} />}
              />
              <Input
                label="Date de fin (optionnel)"
                placeholder="AAAA-MM-JJ"
                value={endDate}
                onChangeText={setEndDate}
                leftIcon={<Calendar size={20} color={theme.muted} />}
              />
            </View>
          )}

          {step === 3 && (
            <View style={styles.step}>
              <ThemedText variant="subheading" style={styles.stepTitle}>
                Distribution & règles
              </ThemedText>

              <ThemedText variant="label" color={theme.subtext} style={styles.fieldLabel}>
                Mode de distribution
              </ThemedText>
              <View style={styles.chipGrid}>
                {distributions.map((dist) => (
                  <TouchableOpacity
                    key={dist.key}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: distributionMode === dist.key ? theme.primary[600] : theme.card,
                        borderColor: distributionMode === dist.key ? theme.primary[600] : theme.border,
                      },
                    ]}
                    onPress={() => setDistributionMode(dist.key)}
                  >
                    <ThemedText variant="small" color={distributionMode === dist.key ? '#ffffff' : theme.subtext}>
                      {dist.label}
                    </ThemedText>
                  </TouchableOpacity>
                ))}
              </View>

              <Input
                label="Montant pénalité de retard (FCFA)"
                placeholder="0"
                value={penaltyAmount}
                onChangeText={setPenaltyAmount}
                keyboardType="numeric"
                leftIcon={<AlertTriangle size={20} color={theme.muted} />}
              />

              <Input
                label="Règlement intérieur (optionnel)"
                placeholder="Règles et conditions de la tontine"
                value={rules}
                onChangeText={setRules}
                multiline
                numberOfLines={4}
                style={{ minHeight: 100, textAlignVertical: 'top' }}
              />

              <Card style={styles.summaryCard}>
                <ThemedText variant="label" style={{ marginBottom: 12 }}>Récapitulatif</ThemedText>
                <SummaryRow label="Nom" value={name || '—'} />
                <SummaryRow label="Catégorie" value={categoryLabels[category] || category} />
                <SummaryRow label="Cotisation" value={`${contributionAmount || '0'} FCFA`} />
                <SummaryRow label="Fréquence" value={frequencyLabels[frequency] || frequency} />
                <SummaryRow label="Participants max" value={maxParticipants || '—'} />
                <SummaryRow label="Distribution" value={distributionLabels[distributionMode] || distributionMode} />
              </Card>

              {error ? (
                <View style={[styles.errorBox, { backgroundColor: theme.error + '15' }]}>
                  <ThemedText variant="caption" color={theme.error}>{error}</ThemedText>
                </View>
              ) : null}
            </View>
          )}

          <View style={styles.spacer} />
        </ScrollView>

        <View style={styles.footer}>
          {step < totalSteps ? (
            <Button
              title="Continuer"
              onPress={() => setStep(step + 1)}
              icon={<Check size={20} color="#ffffff" />}
            />
          ) : (
            <Button title="Créer la tontine" onPress={handleCreate} loading={loading} />
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  const { theme } = useTheme();
  return (
    <View style={styles.summaryRow}>
      <ThemedText variant="small" color={theme.subtext}>{label}</ThemedText>
      <ThemedText variant="small" style={{ fontWeight: '600' }}>{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 12 },
  backButton: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  progressRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, marginBottom: 16 },
  progressDot: { height: 4, borderRadius: 2 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 20 },
  step: { gap: 4 },
  stepTitle: { marginBottom: 16 },
  fieldLabel: { marginBottom: 10, marginTop: 8 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, borderWidth: 1.5 },
  summaryCard: { marginTop: 16, gap: 8 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  errorBox: { padding: 12, borderRadius: 10, marginBottom: 16 },
  spacer: { height: 20 },
  footer: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 12 },
});
