import { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { ThemedText } from '@/components/ThemedText';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { User, Mail, Phone, Lock, Eye, EyeOff, ChevronLeft, Camera, Smartphone } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';

export default function SignupScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [orangeMoney, setOrangeMoney] = useState('');
  const [moovMoney, setMoovMoney] = useState('');

  async function handleSignup() {
    setError('');
    if (!fullName.trim()) {
      setError('Veuillez entrer votre nom complet');
      return;
    }
    if (!phone.trim()) {
      setError('Veuillez entrer votre numéro de téléphone');
      return;
    }
    if (!email.trim()) {
      setError('Veuillez entrer votre adresse e-mail');
      return;
    }
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    setLoading(true);
    try {
      const { data, error: err } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone: phone,
          },
        },
      });

      if (err) throw err;

      if (data.user) {
        await supabase.from('profiles').update({
          orange_money_number: orangeMoney,
          moov_money_number: moovMoney,
        }).eq('id', data.user.id);
        router.replace('/(tabs)');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'inscription');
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
          <ThemedText variant="heading" style={styles.title}>
            Inscription
          </ThemedText>
          <ThemedText variant="body" color={theme.subtext} style={styles.subtitle}>
            Créez votre compte FasoTontine
          </ThemedText>
        </View>

        <View style={styles.avatarContainer}>
          <View style={[styles.avatarPlaceholder, { backgroundColor: theme.primary[100], borderColor: theme.primary[300] }]}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <User size={36} color={theme.primary[600]} />
            )}
          </View>
          <TouchableOpacity style={[styles.cameraButton, { backgroundColor: theme.secondary[500] }]}>
            <Camera size={16} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <Input
          label="Nom complet"
          placeholder="Jean Ouedraogo"
          value={fullName}
          onChangeText={setFullName}
          leftIcon={<User size={20} color={theme.muted} />}
        />
        <Input
          label="Numéro de téléphone"
          placeholder="+226 70 00 00 00"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          leftIcon={<Phone size={20} color={theme.muted} />}
        />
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
        />

        <ThemedText variant="label" color={theme.subtext} style={{ marginTop: 8, marginBottom: 4 }}>
          Comptes de paiement (pour recevoir les cagnottes)
        </ThemedText>
        <Input
          label="Numéro Orange Money"
          placeholder="+226 70 00 00 00"
          value={orangeMoney}
          onChangeText={setOrangeMoney}
          keyboardType="phone-pad"
          leftIcon={<Smartphone size={20} color={theme.muted} />}
        />
        <Input
          label="Numéro Moov Money"
          placeholder="+226 60 00 00 00"
          value={moovMoney}
          onChangeText={setMoovMoney}
          keyboardType="phone-pad"
          leftIcon={<Smartphone size={20} color={theme.muted} />}
        />

        <TouchableOpacity
          style={styles.showPassword}
          onPress={() => setShowPassword(!showPassword)}
        >
          {showPassword ? (
            <EyeOff size={18} color={theme.muted} />
          ) : (
            <Eye size={18} color={theme.muted} />
          )}
          <ThemedText variant="small" color={theme.muted} style={{ marginLeft: 8 }}>
            {showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          </ThemedText>
        </TouchableOpacity>

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: theme.error + '15' }]}>
            <ThemedText variant="caption" color={theme.error}>
              {error}
            </ThemedText>
          </View>
        ) : null}

        <Button title="Créer mon compte" onPress={handleSignup} loading={loading} />

        <View style={styles.footer}>
          <ThemedText variant="body" color={theme.subtext}>
            Déjà un compte ?{' '}
          </ThemedText>
          <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
            <ThemedText variant="label" color={theme.primary[600]}>
              Se connecter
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
    marginBottom: 24,
  },
  title: {
    marginBottom: 8,
  },
  subtitle: {},
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 24,
  position: 'relative',
  alignSelf: 'center',
  width: 100,
    height: 100,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  showPassword: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  errorBox: {
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
});
