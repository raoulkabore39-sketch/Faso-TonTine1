import { TouchableOpacity, Text, ActivityIndicator, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '@/context/ThemeContext';

type Props = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  icon?: React.ReactNode;
  fullWidth?: boolean;
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  icon,
  fullWidth = true,
}: Props) {
  const { theme } = useTheme();

  const getColors = () => {
    switch (variant) {
      case 'primary':
        return { bg: theme.primary[600], text: '#ffffff', border: theme.primary[600] };
      case 'secondary':
        return { bg: theme.secondary[500], text: '#ffffff', border: theme.secondary[500] };
      case 'outline':
        return { bg: 'transparent', text: theme.primary[600], border: theme.border };
      case 'danger':
        return { bg: theme.error, text: '#ffffff', border: theme.error };
      case 'ghost':
        return { bg: 'transparent', text: theme.primary[600], border: 'transparent' };
    }
  };

  const c = getColors();

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.button,
        {
          backgroundColor: c.bg,
          borderColor: c.border,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          opacity: disabled ? 0.5 : 1,
        },
        fullWidth ? { width: '100%' as const } : {},
        style,
      ]}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator color={c.text} size="small" />
      ) : (
        <>
          {icon}
          <Text style={[styles.text, { color: c.text }]}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    minHeight: 50,
    gap: 8,
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
  },
});
