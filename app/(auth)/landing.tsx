import { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Easing, ScrollView, TouchableOpacity, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { ThemedText } from '@/components/ThemedText';
import { Button } from '@/components/Button';
import { LinearGradient } from 'expo-linear-gradient';
import {useAuth} from '@/context/AuthContext';//
import {
  Users, Wallet, ShieldCheck, Bell, TrendingUp, PiggyBank,
  ArrowRight, Sparkles, Check, Smartphone, Globe,
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function LandingScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const featuresAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        delay: 200,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(featuresAnim, {
        toValue: 1,
        duration: 800,
        delay: 400,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const benefits = [
    { icon: Users, title: 'Tontines illimitées', description: 'Créez et gérez vos tontines en famille, entre amis ou collègues', color: theme.primary[600] },
    { icon: Wallet, title: 'Paiements mobiles', description: 'Orange Money, Moov Money et carte bancaire intégrés', color: theme.secondary[500] },
    { icon: ShieldCheck, title: 'Sécurité garantie', description: 'Chiffrement, code PIN et journal des connexions', color: theme.info },
    { icon: Bell, title: 'Rappels automatiques', description: 'Notifications de cotisation et de réception de cagnotte', color: theme.warning },
    { icon: TrendingUp, title: 'Suivi transparent', description: 'Statistiques, rapports et historique complet', color: theme.primary[700] },
    { icon: PiggyBank, title: 'Distribution automatique', description: 'Rotation, tirage au sort ou ordre défini', color: theme.secondary[600] },
  ];

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.background }]} contentContainerStyle={styles.content}>
      <LinearGradient
        colors={[theme.primary[600], theme.primary[800], theme.primary[900]]}
        style={styles.heroSection}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Animated.View
          style={[
            styles.heroContent,
            {
              opacity: fadeAnim,
              transform: [{ scale: logoScale }],
            },
          ]}
        >
          <View style={styles.logoCircle}>
            <Users size={48} color={theme.primary[600]} strokeWidth={2.5} />
          </View>
          <ThemedText variant="heading" color="#ffffff" style={styles.appName}>
            FasoTontine
          </ThemedText>
          <ThemedText variant="subheading" color={theme.primary[100]} style={styles.slogan}>
            La tontine moderne, simple et sécurisée
          </ThemedText>
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Sparkles size={14} color={theme.secondary[400]} />
              <ThemedText variant="small" color={theme.secondary[300]} style={styles.badgeText}>
                Burkina Faso
              </ThemedText>
            </View>
            <View style={styles.badge}>
              <Globe size={14} color={theme.primary[200]} />
              <ThemedText variant="small" color={theme.primary[100]} style={styles.badgeText}>
                4 langues
              </ThemedText>
            </View>
          </View>
        </Animated.View>

        <Animated.View
          style={[
            styles.heroButtons,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Button
            title="Se connecter"
            onPress={() => router.push('/(auth)/login')}
            variant="primary"
            style={styles.heroButton}
          />
          <Button
            title="Créer un compte"
            onPress={() => router.push('/(auth)/signup')}
            variant="secondary"
            style={styles.heroButton}
          />
        </Animated.View>
      </LinearGradient>

      <Animated.View
        style={[
          styles.benefitsSection,
          {
            opacity: featuresAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <ThemedText variant="heading" style={styles.sectionTitle}>
          Pourquoi FasoTontine ?
        </ThemedText>
        <ThemedText variant="body" color={theme.subtext} style={styles.sectionSubtitle}>
          L'application de référence pour gérer vos tontines au Burkina Faso
        </ThemedText>

        <View style={styles.benefitsGrid}>
          {benefits.map((benefit, i) => {
            const Icon = benefit.icon;
            return (
              <View key={i} style={[styles.benefitCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
                <View style={[styles.benefitIcon, { backgroundColor: benefit.color + '15' }]}>
                  <Icon size={24} color={benefit.color} strokeWidth={2} />
                </View>
                <ThemedText variant="label" style={styles.benefitTitle}>
                  {benefit.title}
                </ThemedText>
                <ThemedText variant="small" color={theme.subtext} style={styles.benefitDesc}>
                  {benefit.description}
                </ThemedText>
              </View>
            );
          })}
        </View>
      </Animated.View>

      <View style={[styles.ctaSection, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <ThemedText variant="heading" style={styles.ctaTitle}>
          Prêt à commencer ?
        </ThemedText>
        <ThemedText variant="body" color={theme.subtext} style={styles.ctaSubtitle}>
          Rejoignez des milliers de Burkinabè qui font confiance à FasoTontine
        </ThemedText>
        <View style={styles.ctaButtons}>
          <Button
            title="Se connecter"
            onPress={() => router.push('/(auth)/login')}
            icon={<ArrowRight size={20} color="#ffffff" />}
          />
          <Button
            title="Créer un compte gratuit"
            onPress={() => router.push('/(auth)/signup')}
            variant="outline"
          />
        </View>
      </View>

      <View style={styles.footer}>
        <ThemedText variant="small" color={theme.muted}>
          FasoTontine v1.0.0 - Burkina Faso
        </ThemedText>
        {user?.role === 'admin' && (
          <TouchableOpacity onPress={() => router.push('/admin-setup')} style={styles.adminButton}>
            <ShieldCheck size={12} color={theme.muted} />
            <ThemedText variant="small" color={theme.muted}>
              Configuration administrateur
            </ThemedText>
          </TouchableOpacity>
        </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 20 },
  heroSection: {
    paddingTop: 70,
    paddingBottom: 40,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  heroContent: { alignItems: 'center', marginBottom: 32 },
  logoCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  appName: { fontSize: 36, marginBottom: 12 },
  slogan: { textAlign: 'center', paddingHorizontal: 20, marginBottom: 16 },
  badgeRow: { flexDirection: 'row', gap: 12 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: { fontWeight: '600' },
  heroButtons: { gap: 12, paddingHorizontal: 20 },
  heroButton: {},
  benefitsSection: { paddingHorizontal: 24, paddingTop: 40 },
  sectionTitle: { textAlign: 'center', marginBottom: 8 },
  sectionSubtitle: { textAlign: 'center', marginBottom: 28, paddingHorizontal: 20 },
  benefitsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  benefitCard: {
    width: (width - 60) / 2,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 8,
  },
  benefitIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  benefitTitle: { marginBottom: 2 },
  benefitDesc: { flex: 1 },
  ctaSection: {
    margin: 24,
    borderRadius: 20,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
  },
  ctaTitle: { textAlign: 'center', marginBottom: 8 },
  ctaSubtitle: { textAlign: 'center', marginBottom: 24, paddingHorizontal: 20 },
  ctaButtons: { gap: 12, width: '100%' },
  footer: { alignItems: 'center', paddingVertical: 16, gap: 8 },
  adminButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
