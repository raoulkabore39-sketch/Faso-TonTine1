import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

type Props = {
  label: string;
  variant?: 'success' | 'warning' | 'error' | 'info' | 'neutral' | 'primary' | 'secondary';
  size?: 'sm' | 'md';
};

export function Badge({ label, variant = 'neutral', size = 'md' }: Props) {
  const { theme } = useTheme();

  const getColors = () => {
    switch (variant) {
      case 'success':
        return { bg: theme.primary[100], text: theme.primary[800] };
      case 'warning':
        return { bg: theme.secondary[100], text: theme.secondary[800] };
      case 'error':
        return { bg: theme.error + '20', text: theme.error };
      case 'info':
        return { bg: theme.info + '20', text: theme.info };
      case 'primary':
        return { bg: theme.primary[100], text: theme.primary[700] };
      case 'secondary':
        return { bg: theme.secondary[100], text: theme.secondary[700] };
      default:
        return { bg: theme.muted + '20', text: theme.subtext };
    }
  };

  const c = getColors();

  return (
    <View style={[styles.badge, { backgroundColor: c.bg }, size === 'sm' && styles.badgeSm]}>
      <Text style={[styles.text, { color: c.text }, size === 'sm' && styles.textSm]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeSm: {
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
  },
  textSm: {
    fontSize: 11,
  },
});
