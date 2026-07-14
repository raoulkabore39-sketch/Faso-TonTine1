import { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform, Animated, Easing } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { ThemedText } from '@/components/ThemedText';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { Card } from '@/components/Card';
import { supabase } from '@/lib/supabase';
import { ShieldCheck, Lock, User, Mail, Eye, EyeOff, AlertCircle, Check, Crown } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';

export default function AdminSetupScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(true);
  const [alreadySetup, setAlreadySetup] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const ADMIN_NAME = 'KABORE Raoul';
  const ADMIN_EMAIL = 'raoulkabore39@gmail.com';

  useEffect(() => {
    checkIfSetupComplete();
  }, []);

  useEffect(() => {
    if (!checking && !alreadySetup) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
    }
  }, [checking, alreadySetup]);

  async function checkIfSetupComplete() {
    try {
      const { data } = await supabase
        .from('admin_settings')
        .select('value')
        .eq('key', 'admin_setup_complete')
        .maybeSingle();

      if (data?.value === 'true') {
        setAlreadySetup(true);
      }
    } catch {
      // If we can't check, allow setup
    } finally {
      setChecking(false);
    }
  }

  async function handleCreateAdmin() {
    setError('');
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }
    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    setLoading(true);
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: ADMIN_EMAIL,
        password,
        options: {
          data: {
            full_name: ADMIN_NAME,
          },
        },
      });

      if (signUpError) {
        if (signUpError.message.includes('already')) {
          setError('Ce compte existe déjà. L\'administrateur a déjà été configuré.');
          await supabase.from('admin_settings').upsert({
            key: 'admin_setup_complete',
            value: 'true',
            updated_at: new Date().toISOString(),
          }, { onConflict: 'key' });
          setAlreadySetup(true);
          return;
        }
        throw signUpError;
      }

      if (data.user) {
        await supabase.from('profiles').update({
          role: 'admin',
          full_name: ADMIN_NAME,
        }).eq('id', data.user.id);

        await supabase.from('admin_settings').upsert({
          key: 'admin_setup_complete',
          value: 'true',
          updated_at: new Date().toISOString(),
        }, { onConflict: 'key' });

        router.replace('/(tabs)');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la création du compte administrateur');
    } finally {
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center' }]}>
        <Animated.View style={{ opacity: fadeAnim }}>
          <ShieldCheck size={48} color={theme.primary[600]} />
        </Animated.View>
      </View>
    );
  }

  if (alreadySetup) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 }]}>
        <View style={[styles.disabledIcon, { backgroundColor: theme.error + '15' }]}>
          <Lock size={40} color={theme.error} />
        </View>
        <ThemedText variant="heading" style={{ marginTop: 24, textAlign: 'center' }}>
          Page désactivée
        </ThemedText>
        <ThemedText variant="body" color={theme.subtext} style={{ marginTop: 8, textAlign: 'center' }}>
          Le compte administrateur a déjà été créé. Cette page n'est plus accessible.
        </ThemedText>
        <Button title="Aller à l'accueil" onPress={() => router.replace('/(auth)/landing')} variant="outline" style={{ marginTop: 24, width: 250 }} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'web' ? undefined : 'padding'}>
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={styles.header}>
            <LinearGradient colors={[theme.primary[600], theme.primary[800]]} style={styles.headerIcon}>
              <Crown size={28} color="#ffffff" />
            </LinearGradient>
            <ThemedText variant="heading" style={styles.title}>
              Création du compte Administrateur
            </ThemedText>
            <ThemedText variant="body" color={theme.subtext} style={styles.subtitle}>
              Cette page n'est accessible qu'une seule fois. Après la création, elle sera définitivement désactivée.
            </ThemedText>
          </View>

          <Card style={styles.warningCard}>
            <View style={styles.warningHeader}>
              <ShieldCheck size={18} color={theme.primary[600]} />
              <ThemedText variant="label" color={theme.primary[600]}>
                Informations pré-remplies
              </ThemedText>
            </View>
            <View style={styles.prefilledInfo}>
              <View style={styles.prefilledRow}>
                <User size={16} color={theme.muted} />
                <ThemedText variant="small" color={theme.subtext}>Nom: </ThemedText>
                <ThemedText variant="small" style={{ fontWeight: '600' }}>{ADMIN_NAME}</ThemedText>
              </View>
              <View style={styles.prefilledRow}>
                <Mail size={16} color={theme.muted} />
                <ThemedText variant="small" color={theme.subtext}>Email: </ThemedText>
                <ThemedText variant="small" style={{ fontWeight: '600' }}>{ADMIN_EMAIL}</ThemedText>
              </View>
            </View>
          </Card>

          <ThemedText variant="label" color={theme.subtext} style={styles.fieldLabel}>
            Définissez votre mot de passe
          </ThemedText>
          <Input
            label="Mot de passe"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            leftIcon={<Lock size={20} color={theme.muted} />}
            rightIcon={
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff size={20} color={theme.muted} /> : <Eye size={20} color={theme.muted} />}
              </TouchableOpacity>
            }
          />
          <Input
            label="Confirmer le mot de passe"
            placeholder="••••••••"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showPassword}
            leftIcon={<Lock size={20} color={theme.muted} />}
          />

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: theme.error + '15' }]}>
              <AlertCircle size={16} color={theme.error} />
              <ThemedText variant="caption" color={theme.error} style={{ flex: 1, marginLeft: 8 }}>{error}</ThemedText>
            </View>
          ) : null}

          <Button title="Créer le compte administrateur" onPress={handleCreateAdmin} loading={loading} icon={<ShieldCheck size={20} color="#ffffff" />} />

          <Card style={styles.securityNote}>
            <Lock size={16} color={theme.muted} />
            <ThemedText variant="small" color={theme.subtext} style={{ flex: 1 }}>
              Ce compte sera le seul administrateur de l'application. Le rôle ne pourra pas être modifié ultérieurement.
            </ThemedText>
          </Card>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 24, paddingBottom: 40, paddingTop: 60 },
  header: { alignItems: 'center', marginBottom: 32 },
  headerIcon: { width: 72, height: 72, borderRadius: 36, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  title: { textAlign: 'center', marginBottom: 8, fontSize: 24 },
  subtitle: { textAlign: 'center', paddingHorizontal: 16 },
  warningCard: { marginBottom: 24, gap: 12 },
  warningHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  prefilledInfo: { gap: 8 },
  prefilledRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  fieldLabel: { marginBottom: 4 },
  errorBox: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10, marginBottom: 16 },
  securityNote: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 16 },
  disabledIcon: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
});
