import { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { ThemedText } from '@/components/ThemedText';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { LinearGradient } from 'expo-linear-gradient';
import { Mail, Phone, Lock, Eye, EyeOff, Users, ChevronLeft } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';

export default function LoginScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [mode, setMode] = useState<'email' | 'phone'>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    setError('');
    setLoading(true);
    try {
      if (mode === 'email') {
        if (!email || !password) {
          setError('Veuillez remplir tous les champs');
          setLoading(false);
          return;
        }
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) throw err;
      } else {
        if (!phone) {
          setError('Veuillez entrer votre numéro de téléphone');
          setLoading(false);
          return;
        }
        const formattedPhone = phone.replace(/\s/g, '');
        const emailFromPhone = `${formattedPhone}@fasotontine.bf`;
        const { error: err } = await supabase.auth.signInWithPassword({
          email: emailFromPhone,
          password: phone,
        });
        if (err) throw err;
      }
      router.replace('/(tabs)');
    } catch (err: any) {
      setError(err.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'web' ? undefined : 'padding'}
    >
      <ScrollView
        style={[styles.container, { backgroundColor: theme.background }]}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ChevronLeft size={24} color={theme.text} />
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={[styles.logoCircle, { backgroundColor: theme.primary[100] }]}>
            <Users size={32} color={theme.primary[600]} strokeWidth={2.5} />
          </View>
          <ThemedText variant="heading" style={styles.title}>
            Connexion
          </ThemedText>
          <ThemedText variant="body" color={theme.subtext} style={styles.subtitle}>
            Connectez-vous à votre compte FasoTontine
          </ThemedText>
        </View>

        <View style={[styles.tabContainer, { backgroundColor: theme.input, borderColor: theme.border }]}>
          <TouchableOpacity
            style={[
              styles.tab,
              mode === 'email' && { backgroundColor: theme.card },
            ]}
            onPress={() => setMode('email')}
          >
            <Mail size={18} color={mode === 'email' ? theme.primary[600] : theme.muted} />
            <ThemedText
              variant="label"
              color={mode === 'email' ? theme.primary[600] : theme.muted}
            >
              E-mail
            </ThemedText>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tab,
              mode === 'phone' && { backgroundColor: theme.card },
            ]}
            onPress={() => setMode('phone')}
          >
            <Phone size={18} color={mode === 'phone' ? theme.primary[600] : theme.muted} />
            <ThemedText
              variant="label"
              color={mode === 'phone' ? theme.primary[600] : theme.muted}
            >
              Téléphone
            </ThemedText>
          </TouchableOpacity>
        </View>

        {mode === 'email' ? (
          <>
            <Input
              label="Adresse e-mail"
              placeholder="votre@email.com"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={<Mail size={20} color={theme.muted} />}
            />
            <Input
              label="Mot de passe"
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              leftIcon={<Lock size={20} color={theme.muted} />}
              rightIcon={
                <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                  {showPassword ? (
                    <EyeOff size={20} color={theme.muted} />
                  ) : (
                    <Eye size={20} color={theme.muted} />
                  )}
                </TouchableOpacity>
              }
            />
          </>
        ) : (
          <Input
            label="Numéro de téléphone"
            placeholder="+226 70 00 00 00"
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            leftIcon={<Phone size={20} color={theme.muted} />}
          />
        )}

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: theme.error + '15' }]}>
            <ThemedText variant="caption" color={theme.error}>
              {error}
            </ThemedText>
          </View>
        ) : null}

        <TouchableOpacity style={styles.forgotLink}>
          <ThemedText variant="label" color={theme.primary[600]}>
            Mot de passe oublié ?
          </ThemedText>
        </TouchableOpacity>

        <Button title="Se connecter" onPress={handleLogin} loading={loading} />

        <View style={styles.dividerContainer}>
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          <ThemedText variant="small" color={theme.muted}>
            ou
          </ThemedText>
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
        </View>

        <View style={styles.footer}>
          <ThemedText variant="body" color={theme.subtext}>
            Pas encore de compte ?{' '}
          </ThemedText>
          <TouchableOpacity onPress={() => router.push('/(auth)/signup')}>
            <ThemedText variant="label" color={theme.primary[600]}>
              S'inscrire
            </ThemedText>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  backButton: {
    marginTop: 50,
    marginBottom: 12,
    alignSelf: 'flex-start',
    padding: 8,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    marginBottom: 24,
    borderWidth: 1.5,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  errorBox: {
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: 24,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
    gap: 12,
  },
  divider: {
    flex: 1,
    height: 1,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
