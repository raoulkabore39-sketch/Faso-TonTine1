import { useState, useRef } from 'react';
import { View, StyleSheet, Dimensions, ScrollView, TouchableOpacity, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/context/ThemeContext';
import { ThemedText } from '@/components/ThemedText';
import { Button } from '@/components/Button';
import { LinearGradient } from 'expo-linear-gradient';
import { Users, Wallet, Bell, ShieldCheck, ChevronRight } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const slides = [
  {
    icon: Users,
    title: 'Créez vos tontines',
    description: 'Regroupez famille, amis, collègues et associations pour épargner ensemble en toute simplicité.',
    color: '#10b981',
  },
  {
    icon: Wallet,
    title: 'Gérez les paiements',
    description: 'Suivez les cotisations via Orange Money, Moov Money, carte bancaire ou paiement manuel.',
    color: '#f97316',
  },
  {
    icon: Bell,
    title: 'Restez informé',
    description: 'Recevez des rappels de cotisation, confirmations de paiement et notifications de cagnotte.',
    color: '#3b82f6',
  },
  {
    icon: ShieldCheck,
    title: 'Sécurité garantie',
    description: 'Code PIN, chiffrement des données, déconnexion automatique et journal des connexions.',
    color: '#8b5cf6',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const [index, setIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<ScrollView>(null);

  function handleNext() {
    if (index < slides.length - 1) {
      const next = index + 1;
      setIndex(next);
      scrollRef.current?.scrollTo({ x: next * width, animated: true });
    } else {
      router.replace('/(auth)/landing');
    }
  }

  function handleSkip() {
    router.replace('/(auth)/login');
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleSkip}>
          <ThemedText variant="label" color={theme.muted}>
            Passer
          </ThemedText>
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: false })}
        onMomentumScrollEnd={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / width);
          setIndex(i);
        }}
        style={styles.scrollView}
      >
        {slides.map((slide, i) => {
          const Icon = slide.icon;
          return (
            <View key={i} style={[styles.slide, { width }]}>
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: slide.color + '15',
                    borderColor: slide.color + '30',
                  },
                ]}
              >
                <Icon size={56} color={slide.color} strokeWidth={2} />
              </View>
              <ThemedText variant="heading" style={styles.title}>
                {slide.title}
              </ThemedText>
              <ThemedText variant="body" color={theme.subtext} style={styles.description}>
                {slide.description}
              </ThemedText>
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots}>
          {slides.map((_, i) => {
            const dotOpacity = scrollX.interpolate({
              inputRange: [(i - 1) * width, i * width, (i + 1) * width],
              outputRange: [0.3, 1, 0.3],
              extrapolate: 'clamp',
            });
            const dotWidth = scrollX.interpolate({
              inputRange: [(i - 1) * width, i * width, (i + 1) * width],
              outputRange: [8, 24, 8],
              extrapolate: 'clamp',
            });
            return (
              <Animated.View
                key={i}
                style={[
                  styles.dot,
                  {
                    width: dotWidth,
                    opacity: dotOpacity,
                    backgroundColor: theme.primary[600],
                  },
                ]}
              />
            );
          })}
        </View>

        <Button
          title={index === slides.length - 1 ? 'Commencer' : 'Suivant'}
          onPress={handleNext}
          icon={index === slides.length - 1 ? undefined : <ChevronRight size={20} color="#ffffff" />}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  scrollView: {
    flex: 1,
  },
  slide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    borderWidth: 2,
  },
  title: {
    textAlign: 'center',
    marginBottom: 16,
  },
  description: {
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 48,
    gap: 24,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
});
