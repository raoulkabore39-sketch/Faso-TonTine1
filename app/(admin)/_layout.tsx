import { View, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { ThemedText } from '@/components/ThemedText';
import { Button } from '@/components/Button';
import { ShieldX, ArrowLeft } from 'lucide-react-native';
import { useState } from 'react';

export default function AdminLayout() {
  const { session, profile, loading, isAdmin } = useAuth();
  const { theme } = useTheme();
  const [denied, setDenied] = useState(false);

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary[600]} />
      </View>
    );
  }

  if (!session) {
    return <Redirect href="/(auth)/landing" />;
  }

  if (!isAdmin) {
    return (
      <View style={[styles.container, { backgroundColor: theme.background, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 }]}>
        <View style={[styles.deniedIcon, { backgroundColor: theme.error + '15' }]}>
          <ShieldX size={48} color={theme.error} />
        </View>
        <ThemedText variant="heading" style={{ marginTop: 24, textAlign: 'center' }}>
          Accès refusé
        </ThemedText>
        <ThemedText variant="body" color={theme.subtext} style={{ marginTop: 8, textAlign: 'center' }}>
          Vous n'avez pas les permissions nécessaires pour accéder au panneau d'administration.
        </ThemedText>
        <Button
          title="Retour au tableau de bord"
          onPress={() => {}}
          variant="primary"
          style={{ marginTop: 24, width: 280 }}
        />
        <Redirect href="/(tabs)" />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

import { Stack } from 'expo-router';

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  deniedIcon: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
});
